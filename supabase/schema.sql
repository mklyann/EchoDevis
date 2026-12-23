-- Schéma de l'application connectée. À exécuter une fois dans l'éditeur SQL de Supabase.

create table entreprises (
  id uuid primary key default gen_random_uuid(),
  proprietaire uuid not null references auth.users on delete cascade,
  nom text not null,
  signataire text not null,
  telephone text not null default '',
  email_reponse text not null,
  couleur text not null default '#1f5f4a',
  logo_url text,
  envoi_auto boolean not null default false,
  -- E-mails d'alerte choisis par l'artisan.
  alerte_desinscription boolean not null default true,
  alerte_echec boolean not null default true,
  alerte_signature boolean not null default true,
  created_at timestamptz not null default now()
);

create table devis (
  id uuid primary key default gen_random_uuid(),
  entreprise_id uuid not null references entreprises on delete cascade,
  numero text not null,
  client_prenom text not null,
  client_nom text not null,
  client_email text not null,
  client_ville text not null default '',
  travaux text not null,
  montant numeric(10, 2) not null check (montant > 0),
  date_envoi date not null,
  statut text not null default 'en_attente' check (statut in ('en_attente', 'repondu', 'accepte', 'refuse', 'perdu')),
  date_reponse date,
  consentement boolean not null default false,
  desinscrit boolean not null default false,
  -- Le client a arrêté toutes les relances de l'entreprise, devis futurs compris.
  desinscrit_tout boolean not null default false,
  desinscrit_a timestamptz,
  ne_pas_relancer boolean not null default false,
  -- Pour le journal : dernier arrêt ou reprise des relances, dernier envoi automatique refusé, suppression par l'artisan.
  arrete_le date default current_date,
  arrete_a timestamptz default now(),
  echec_le date,
  echec_a timestamptz,
  echec_raison text,
  supprime_le date,
  supprime_a timestamptz,
  created_at timestamptz not null default now()
);

create table relances (
  id uuid primary key default gen_random_uuid(),
  devis_id uuid not null references devis on delete cascade,
  date date not null,
  objet text not null,
  texte text not null,
  -- Envoyée par le serveur : seule le matin (envoi_auto), ou après validation du message par l'artisan (validee).
  envoi_auto boolean not null default false,
  validee boolean not null default false,
  note_le timestamptz default now(),
  unique (devis_id, date)
);

create index entreprises_proprietaire on entreprises (proprietaire);
create index on devis (entreprise_id);
create index on relances (devis_id);

-- Chaque compte ne voit et ne modifie que les données de son entreprise.
alter table entreprises enable row level security;
alter table devis enable row level security;
alter table relances enable row level security;

create policy "son entreprise" on entreprises for all
  using (proprietaire = auth.uid()) with check (proprietaire = auth.uid());

create policy "ses devis" on devis for all
  using (entreprise_id in (select id from entreprises where proprietaire = auth.uid()))
  with check (entreprise_id in (select id from entreprises where proprietaire = auth.uid()));

create policy "ses relances" on relances for all
  using (devis_id in (select d.id from devis d join entreprises e on e.id = d.entreprise_id where e.proprietaire = auth.uid()))
  with check (devis_id in (select d.id from devis d join entreprises e on e.id = d.entreprise_id where e.proprietaire = auth.uid()));

-- Les projets Supabase récents n'ouvrent plus les nouvelles tables à l'API : on les ouvre aux comptes connectés, les règles ci-dessus filtrent.
grant select, insert, update, delete on entreprises, devis, relances to authenticated, service_role;

create or replace function noter_arret() returns trigger language plpgsql set search_path = '' as $$
begin
  new.arrete_le := current_date;
  new.arrete_a := now();
  -- Gardée à part : une signature remplace arrete_a, pas la date de la désinscription.
  if (new.desinscrit and not old.desinscrit) or (new.desinscrit_tout and not old.desinscrit_tout) then
    new.desinscrit_a := now();
  end if;
  return new;
end $$;

create or replace trigger devis_arret before update on devis for each row
  when ((old.statut, old.consentement, old.desinscrit, old.desinscrit_tout, old.ne_pas_relancer)
    is distinct from (new.statut, new.consentement, new.desinscrit, new.desinscrit_tout, new.ne_pas_relancer))
  execute function noter_arret();

-- Heure exacte de l'échec et de la suppression, pour l'ordre du journal.
create or replace function noter_echec() returns trigger language plpgsql set search_path = '' as $$
begin
  new.echec_a := now();
  return new;
end $$;
create or replace trigger devis_echec before update of echec_le on devis for each row execute function noter_echec();
create or replace function noter_suppression() returns trigger language plpgsql set search_path = '' as $$
begin
  new.supprime_a := now();
  return new;
end $$;
create or replace trigger devis_suppression before update of supprime_le on devis for each row execute function noter_suppression();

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
-- par adresse e-mail, 3 demandes libres, puis 5 minutes entre deux demandes ;
-- par adresse IP, 20 demandes libres, puis 5 minutes ; pour tout le site, 100 demandes, puis 5 minutes.
create or replace function demander_connexion(p_email text, p_ip text) returns integer language plpgsql set search_path = '' as $$
declare
  attente integer;
begin
  -- Une demande à la fois : deux clics simultanés ne passent pas ensemble sous la limite.
  perform pg_advisory_xact_lock(hashtext('demander_connexion'));
  delete from public.demandes_connexion where cree_le < now() - interval '1 day';

  select greatest(0, ceil(extract(epoch from greatest(
    max(cree_le) filter (where email = p_email) + case when count(*) filter (where email = p_email) >= 3 then interval '5 minutes' else interval '0' end,
    max(cree_le) filter (where ip = p_ip) + case when count(*) filter (where ip = p_ip) >= 20 then interval '5 minutes' else interval '0' end,
    max(cree_le) + case when count(*) >= 100 then interval '5 minutes' else interval '0' end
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

-- Agences. Elles seules peuvent avoir plusieurs entreprises.
create table if not exists agences (
  proprietaire uuid primary key references auth.users on delete cascade,
  nom text not null,
  -- Relevé à la main pour une agence qui en a besoin.
  max_entreprises integer not null default 5,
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
  return (select count(*) from public.entreprises where proprietaire = auth.uid())
    < coalesce((select max_entreprises from public.agences where proprietaire = auth.uid()), 1);
end $$;
revoke all on function peut_creer_entreprise() from public, anon;
grant execute on function peut_creer_entreprise() to authenticated;
drop policy if exists "une entreprise par compte, sauf agence" on entreprises;
create policy "une entreprise par compte, sauf agence" on entreprises as restrictive for insert to authenticated with check (peut_creer_entreprise());

-- PDF du devis, joint par l'artisan. Lisible dans les règles de la base et effacé avec le compte, contrairement à un fichier à part.
-- shortcut: gardé en base64 dans la table, à déplacer vers Supabase Storage avant 100 devis de 3 Mo (l'offre gratuite s'arrête à 500 Mo).
create table if not exists documents (
  devis_id uuid primary key references devis on delete cascade,
  nom text not null check (length(nom) <= 200),
  contenu text not null check (contenu like 'JVBERi%' and length(contenu) <= 4200000),
  empreinte text not null generated always as (encode(sha256(decode(contenu, 'base64')), 'hex')) stored,
  ajoute_le timestamptz not null default now()
);

-- Signature en ligne du client. Écrite par le serveur seul, jamais modifiée : c'est la preuve.
create table if not exists signatures (
  devis_id uuid primary key references devis on delete cascade,
  signataire text not null,
  email text not null,
  signe_le timestamptz not null default now(),
  ip text not null default '',
  empreinte text not null,
  -- Le devis tel qu'il était au moment de signer.
  numero text not null,
  travaux text not null,
  montant numeric(10, 2) not null
);

alter table documents enable row level security;
alter table signatures enable row level security;
revoke all on documents, signatures from anon, authenticated;
grant select, insert, update, delete on documents to authenticated, service_role;
grant select on signatures to authenticated;
grant select, insert on signatures to service_role;

drop policy if exists "ses documents" on documents;
create policy "ses documents" on documents for all to authenticated
  using (devis_id in (select id from devis)) with check (devis_id in (select id from devis));
drop policy if exists "ses signatures" on signatures;
create policy "ses signatures" on signatures for select to authenticated using (devis_id in (select id from devis));

-- Un devis signé et son PDF ne s'effacent plus et ne changent plus. Seul le statut peut encore évoluer, sans revenir « en attente » : il serait relancé.
create or replace function devis_signe(p_devis uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.signatures where devis_id = p_devis);
$$;
revoke all on function devis_signe(uuid) from public, anon;
grant execute on function devis_signe(uuid) to authenticated, service_role;

drop policy if exists "devis signé non effaçable" on devis;
create policy "devis signé non effaçable" on devis as restrictive for delete to authenticated using (not devis_signe(id));
drop policy if exists "document signé non modifiable" on documents;
create policy "document signé non modifiable" on documents as restrictive for update to authenticated using (not devis_signe(devis_id)) with check (not devis_signe(devis_id));
drop policy if exists "document signé non effaçable" on documents;
create policy "document signé non effaçable" on documents as restrictive for delete to authenticated using (not devis_signe(devis_id));

create or replace function proteger_devis_signe() returns trigger language plpgsql set search_path = '' as $$
begin
  if public.devis_signe(old.id) and (new.statut = 'en_attente'
    or (new.numero, new.travaux, new.montant, new.client_nom, new.client_prenom, new.client_email)
      is distinct from (old.numero, old.travaux, old.montant, old.client_nom, old.client_prenom, old.client_email)) then
    raise exception 'devis signé';
  end if;
  return new;
end $$;
create or replace trigger devis_signe_protege before update on devis for each row execute function proteger_devis_signe();

-- Signe et passe le devis en « accepté » d'un seul bloc. Renvoie signe, deja, change (le PDF n'est plus celui que le client a lu) ou ferme.
create or replace function signer_devis(p_devis uuid, p_signataire text, p_ip text, p_empreinte text) returns text language plpgsql set search_path = '' as $$
declare
  d public.devis;
begin
  select * into d from public.devis where id = p_devis for update;
  if public.devis_signe(p_devis) then return 'deja'; end if;
  if d.id is null or d.supprime_le is not null or d.statut not in ('en_attente', 'repondu') then return 'ferme'; end if;
  -- Le verrou empêche de remplacer le PDF pendant la signature.
  perform 1 from public.documents where devis_id = p_devis and empreinte = p_empreinte for update;
  if not found then return 'change'; end if;
  insert into public.signatures (devis_id, signataire, email, ip, empreinte, numero, travaux, montant)
    values (p_devis, p_signataire, d.client_email, p_ip, p_empreinte, d.numero, d.travaux, d.montant);
  update public.devis set statut = 'accepte', date_reponse = (now() at time zone 'Europe/Paris')::date where id = p_devis;
  return 'signe';
end $$;
revoke all on function signer_devis(uuid, text, text, text) from public, anon, authenticated;
grant execute on function signer_devis(uuid, text, text, text) to service_role;

-- Alertes par e-mail à l'artisan : ce qui est parti.
create table alertes (
  id uuid primary key default gen_random_uuid(),
  -- Une alerte de test n'a pas de devis, seulement une entreprise.
  devis_id uuid references devis on delete cascade,
  entreprise_id uuid references entreprises on delete cascade,
  type text not null check (type in ('desinscription', 'echec', 'signature', 'test')),
  envoyee_le timestamptz not null default now(),
  -- Pourquoi l'alerte n'est pas partie, sinon vide.
  echec text
);
create index alertes_devis on alertes (devis_id);
alter table alertes enable row level security;
revoke all on alertes from anon, authenticated;
grant select on alertes to authenticated;
grant select, insert on alertes to service_role;
create policy "ses alertes" on alertes for select to authenticated using (devis_id in (select id from devis) or entreprise_id in (select id from entreprises));

-- Logo déposé depuis un fichier, réduit en PNG par le navigateur. Servi par api/logo.ts, car les messageries bloquent une image collée dans l'e-mail.
create table logos (
  entreprise_id uuid primary key references entreprises on delete cascade,
  contenu text not null check (contenu like 'iVBORw0KGgo%' and length(contenu) <= 700000)
);
alter table logos enable row level security;
revoke all on logos from anon, authenticated;
grant select, insert, update, delete on logos to authenticated, service_role;
create policy "son logo" on logos for all to authenticated
  using (entreprise_id in (select id from entreprises)) with check (entreprise_id in (select id from entreprises));


-- Un compte ouvre lui-même son espace agence, limité à 5 entreprises. Seul l'éditeur SQL peut relever cette limite.
grant insert (proprietaire, nom) on agences to authenticated;
create policy "ouvrir son agence" on agences for insert to authenticated with check (proprietaire = auth.uid() and length(trim(nom)) between 1 and 100);
