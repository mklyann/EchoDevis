-- Schéma de l'application connectée. À exécuter une fois dans l'éditeur SQL de Supabase.

create table entreprises (
  id uuid primary key default gen_random_uuid(),
  proprietaire uuid not null unique references auth.users on delete cascade,
  nom text not null,
  signataire text not null,
  telephone text not null default '',
  email_reponse text not null,
  couleur text not null default '#1f5f4a',
  logo_url text,
  envoi_auto boolean not null default false,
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
  ne_pas_relancer boolean not null default false,
  -- Pour le journal : dernier arrêt ou reprise des relances, dernier envoi automatique refusé.
  arrete_le date default current_date,
  echec_le date,
  created_at timestamptz not null default now()
);

create table relances (
  id uuid primary key default gen_random_uuid(),
  devis_id uuid not null references devis on delete cascade,
  date date not null,
  objet text not null,
  texte text not null,
  envoi_auto boolean not null default false,
  unique (devis_id, date)
);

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
