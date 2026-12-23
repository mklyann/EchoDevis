# ÉchoDevis

Beaucoup de devis restent sans réponse parce que personne ne relance le client. ÉchoDevis repère les devis en attente, prépare les relances au nom de l'artisan et arrête tout quand le client répond.

**[Essayer la démo, sans compte](https://echodevis.fr/demo)** ou [voir la vidéo de 34 secondes](https://echodevis.fr/#video)

<p align="center">
  <a href="https://echodevis.fr/demo"><img src="docs/sequence.gif" alt="Un clic sur Préparer la relance ouvre un message déjà rédigé" width="720"></a>
</p>

## Ce que fait l'outil

- Il relance un devis à J+1, J+3 et J+7, avec un ton différent à chaque message. Un client ne reçoit jamais deux relances le même jour, même s'il a plusieurs devis.
- Claude rédige le message. Sans clé API, ou si l'API ne répond pas, des modèles intégrés prennent le relais.
- Un devis en PDF est lu dans le navigateur : le client, les travaux, le montant et la date se remplissent, et l'artisan vérifie avant d'enregistrer.
- Les devis s'importent aussi en CSV : l'aperçu montre les lignes rejetées avec leur raison, et les doublons.
- Par défaut, l'artisan valide chaque message avant l'envoi. L'envoi automatique du matin est un choix.
- Un journal exportable en CSV montre chaque relance envoyée, refusée ou arrêtée, avec sa raison.
- À l'essai : le client lit et signe son devis en ligne, sans compte. La signature arrête les relances et reste dans le journal avec sa date et l'empreinte du PDF.
- L'artisan choisit ses alertes : un e-mail quand un client signe, se désinscrit ou quand une relance automatique échoue.
- Dans l'espace connecté, chaque entreprise a son logo et sa couleur, et peut s'envoyer un devis d'essai pour voir tout le parcours du client. Une agence gère plusieurs entreprises depuis un seul compte.

![Tableau de bord de la démo](docs/tableau-de-bord.png)

## Choix techniques

React et TypeScript pour l'interface, Supabase (PostgreSQL) pour les données et les comptes, fonctions serverless et tâche planifiée sur Vercel, Resend pour les e-mails.

- La démo et le produit partagent les mêmes écrans. Seule la source des données change : le navigateur pour l'une, Supabase pour l'autre.
- L'isolation entre entreprises est faite par la base, avec les règles d'accès de PostgreSQL (row level security). Une erreur dans l'interface ne peut pas montrer les devis d'une autre entreprise.
- Une contrainte unique sur le devis et le jour empêche d'envoyer deux fois la même relance.
- Ouvrir le lien de désinscription ne change rien, le client doit confirmer. Les antivirus de messagerie ouvrent les liens à sa place et l'auraient désinscrit sans lui.
- Les pages publiques sont écrites en HTML à la construction du site (`src/prerendu.tsx`) : elles s'affichent sans attendre le JavaScript et les moteurs de recherche les lisent entières.
- Un compte ne peut ni modifier ni effacer une relance envoyée par le serveur : la base le refuse. Le journal et le plafond de 20 envois par jour en dépendent.
- La signature et le passage du devis en « accepté » se font dans une seule transaction. Ensuite, la base refuse de modifier le devis, son PDF ou la preuve.
- Un devis sans l'accord du client n'est jamais relancé. L'adresse e-mail du client n'est jamais transmise à Claude.

Les 177 tests Vitest portent surtout sur ce qui ferait du tort à un client : calendrier des relances, consentement, désinscription, signature, import, paiement. D'autres relisent les pages publiques : promesses, titres, liens internes, données structurées, plan du site.

## Où en est le projet

ÉchoDevis est en phase de test, et la démo tourne sur des données fictives. L'espace connecté a été essayé sur un vrai projet Supabase, avec de vrais e-mails reçus, mais l'outil n'a pas encore servi avec de vrais clients. Le paiement est prêt mais désactivé. L'outil ne lit pas encore les réponses : l'artisan les signale d'un clic.

## Lancer le projet

```bash
npm install
npm run dev
npm test
npm run controle   # vérifie le site publié : pages, liens, 404, redirections
```

L'accueil et la démo fonctionnent sans configuration. Pour l'espace connecté, voir [le guide de déploiement](docs/deploiement.md).

Le calendrier des relances est dans `src/lib/relances.ts`, l'envoi du matin dans `api/cron.ts` et les règles d'accès dans `supabase/schema.sql`.

## Auteur

Yann Moukoulou : [portfolio](https://yannmoukoulou.com), [LinkedIn](https://linkedin.com/in/yann-moukoulou)

Musique de la vidéo : Ehrling, « Sommar ». Code publié pour consultation, tous droits réservés.
