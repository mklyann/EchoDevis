-- Met une base existante au niveau de schema.sql. Peut être relancé sans risque, aucune donnée n'est effacée.
alter table devis drop constraint if exists devis_statut_check;
alter table devis add constraint devis_statut_check check (statut in ('en_attente', 'repondu', 'accepte', 'refuse', 'perdu'));
alter table devis add column if not exists ne_pas_relancer boolean not null default false;
alter table devis add column if not exists desinscrit_tout boolean not null default false;
alter table devis add column if not exists arrete_le date;
alter table devis alter column arrete_le set default current_date;
alter table devis add column if not exists echec_le date;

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
