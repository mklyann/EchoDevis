-- À lancer une fois sur une base créée avant l'ajout du statut « A répondu ».
alter table devis drop constraint if exists devis_statut_check;
alter table devis add constraint devis_statut_check check (statut in ('en_attente', 'repondu', 'accepte', 'refuse', 'perdu'));
