-- Met une base existante au niveau de schema.sql. Peut être relancé sans risque, aucune donnée n'est effacée.
alter table devis drop constraint if exists devis_statut_check;
alter table devis add constraint devis_statut_check check (statut in ('en_attente', 'repondu', 'accepte', 'refuse', 'perdu'));
alter table devis add column if not exists ne_pas_relancer boolean not null default false;
alter table devis add column if not exists desinscrit_tout boolean not null default false;
alter table devis add column if not exists arrete_le date;
alter table devis alter column arrete_le set default current_date;
alter table devis add column if not exists echec_le date;
alter table devis add column if not exists echec_raison text;
alter table devis add column if not exists supprime_le date;
alter table relances add column if not exists validee boolean not null default false;
alter table entreprises drop constraint if exists entreprises_proprietaire_key;
create index if not exists entreprises_proprietaire on entreprises (proprietaire);

create or replace function noter_arret() returns trigger language plpgsql set search_path = '' as $$
begin
  new.arrete_le := current_date;
  return new;
end $$;

create or replace trigger devis_arret before update on devis for each row
  when ((old.statut, old.consentement, old.desinscrit, old.desinscrit_tout, old.ne_pas_relancer)
    is distinct from (new.statut, new.consentement, new.desinscrit, new.desinscrit_tout, new.ne_pas_relancer))
  execute function noter_arret();

-- Lien avec le client Stripe. Réservé au serveur : aucune règle d'accès, donc invisible pour les comptes connectés.
create table if not exists abonnements (
  entreprise_id uuid primary key references entreprises on delete cascade,
  client_stripe text not null unique
);
alter table abonnements enable row level security;
revoke all on abonnements from anon, authenticated;
grant select, insert, update, delete on abonnements to service_role;

-- Demandes d'e-mail de connexion, gardées un jour. Réservé au serveur, comme la fonction qui suit.
create table if not exists demandes_connexion (
  email text not null,
  ip text not null,
  cree_le timestamptz not null default now()
);
create index if not exists demandes_connexion_cree_le on demandes_connexion (cree_le);
alter table demandes_connexion enable row level security;
revoke all on demandes_connexion from anon, authenticated;
grant select, insert, delete on demandes_connexion to service_role;

-- Accepte la demande et renvoie 0, ou renvoie le nombre de secondes à attendre. Sur une heure glissante :
-- par adresse e-mail, 3 demandes libres, puis 2, 5 et 10 minutes entre deux demandes ;
-- par adresse IP, 20 demandes libres, puis 10 minutes ; pour tout le site, 100 demandes, puis 10 minutes.
create or replace function demander_connexion(p_email text, p_ip text) returns integer language plpgsql set search_path = '' as $$
declare
  attente integer;
begin
  -- Une demande à la fois : deux clics simultanés ne passent pas ensemble sous la limite.
  perform pg_advisory_xact_lock(hashtext('demander_connexion'));
  delete from public.demandes_connexion where cree_le < now() - interval '1 day';

  select greatest(0, ceil(extract(epoch from greatest(
    max(cree_le) filter (where email = p_email) + case count(*) filter (where email = p_email)
      when 0 then interval '0' when 1 then interval '0' when 2 then interval '0'
      when 3 then interval '2 minutes' when 4 then interval '5 minutes' else interval '10 minutes' end,
    max(cree_le) filter (where ip = p_ip) + case when count(*) filter (where ip = p_ip) >= 20 then interval '10 minutes' else interval '0' end,
    max(cree_le) + case when count(*) >= 100 then interval '10 minutes' else interval '0' end
  ) - now())))::integer
  into attente
  from public.demandes_connexion
  where cree_le > now() - interval '1 hour';

  if coalesce(attente, 0) > 0 then
    return attente;
  end if;
  insert into public.demandes_connexion (email, ip) values (p_email, p_ip);
  return 0;
end $$;
revoke all on function demander_connexion(text, text) from public, anon, authenticated;
grant execute on function demander_connexion(text, text) to service_role;

-- Ce que le serveur a envoyé fait foi : un compte ne peut ni l'inventer, ni le modifier, ni l'effacer. Le plafond du jour en dépend aussi.
drop policy if exists "envoi noté par le serveur" on relances;
create policy "envoi noté par le serveur" on relances as restrictive for insert to authenticated with check (not envoi_auto and not validee);
drop policy if exists "envoi non modifiable" on relances;
create policy "envoi non modifiable" on relances as restrictive for update to authenticated using (not envoi_auto and not validee) with check (not envoi_auto and not validee);
drop policy if exists "envoi non effaçable" on relances;
create policy "envoi non effaçable" on relances as restrictive for delete to authenticated using (not envoi_auto and not validee);
-- Une fonction, car les règles de devis et de relances se liraient l'une l'autre sans fin.
create or replace function relance_par_serveur(p_devis uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.relances where devis_id = p_devis and (envoi_auto or validee));
$$;
revoke all on function relance_par_serveur(uuid) from public, anon;
grant execute on function relance_par_serveur(uuid) to authenticated;
drop policy if exists "devis relancé non effaçable" on devis;
create policy "devis relancé non effaçable" on devis as restrictive for delete to authenticated using (not relance_par_serveur(id));
revoke delete on entreprises from authenticated;

-- Agences pilotes, ajoutées à la main (voir docs/deploiement.md). Elles seules peuvent avoir plusieurs entreprises.
create table if not exists agences (
  proprietaire uuid primary key references auth.users on delete cascade,
  nom text not null,
  created_at timestamptz not null default now()
);
alter table agences enable row level security;
revoke all on agences from anon, authenticated;
grant select on agences to authenticated;
grant select, insert, update, delete on agences to service_role;
drop policy if exists "son agence" on agences;
create policy "son agence" on agences for select to authenticated using (proprietaire = auth.uid());

create or replace function peut_creer_entreprise() returns boolean language plpgsql security definer set search_path = '' as $$
begin
  -- Deux créations simultanées ne passent pas ensemble.
  perform pg_advisory_xact_lock(hashtext('entreprise ' || auth.uid()::text));
  return exists (select 1 from public.agences where proprietaire = auth.uid())
    or not exists (select 1 from public.entreprises where proprietaire = auth.uid());
end $$;
revoke all on function peut_creer_entreprise() from public, anon;
grant execute on function peut_creer_entreprise() to authenticated;
drop policy if exists "une entreprise par compte, sauf agence" on entreprises;
create policy "une entreprise par compte, sauf agence" on entreprises as restrictive for insert to authenticated with check (peut_creer_entreprise());
