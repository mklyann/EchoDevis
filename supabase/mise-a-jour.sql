-- Met une base existante au niveau de schema.sql. Peut être relancé sans risque, aucune donnée n'est effacée.
alter table devis drop constraint if exists devis_statut_check;
alter table devis add constraint devis_statut_check check (statut in ('en_attente', 'repondu', 'accepte', 'refuse', 'perdu'));
alter table devis add column if not exists ne_pas_relancer boolean not null default false;
alter table devis add column if not exists desinscrit_tout boolean not null default false;
