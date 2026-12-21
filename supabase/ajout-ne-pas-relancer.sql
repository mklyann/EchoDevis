-- À lancer une fois sur une base créée avant l'ajout du bouton « Ne pas relancer ».
alter table devis add column if not exists ne_pas_relancer boolean not null default false;
