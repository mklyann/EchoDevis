# Déployer l'espace connecté

1. Créer un projet Supabase (région Europe) et exécuter `supabase/schema.sql` dans son éditeur SQL. Pour mettre à jour une base plus ancienne, exécuter `supabase/mise-a-jour.sql`.
2. Dans Supabase, Authentication, URL Configuration, ajouter `https://<votre-domaine>/app` aux adresses de redirection.
3. Importer le dépôt dans Vercel et définir ces variables :

| Variable | Rôle |
|---|---|
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | connexion du navigateur à Supabase (clés publiques) |
| `SUPABASE_SERVICE_ROLE_KEY` | accès serveur pour la connexion, la tâche du matin et la désinscription (secrète) |
| `CRON_SECRET` | protège la tâche planifiée |
| `VITE_SITE_URL` | adresse du site, sans barre finale (facultative : `https://echodevis.fr` par défaut, dans `src/lib/site.ts`). Elle sert aux métadonnées, au sitemap et aux liens des e-mails |
| `RESEND_API_KEY`, `RESEND_FROM` | envoi des e-mails depuis un domaine vérifié chez Resend |
| `STRIPE_SECRET_KEY`, `STRIPE_PRICE` | paiement (facultatives, voir plus bas) |
| `ANTHROPIC_API_KEY` | rédaction par Claude (facultative) |

La tâche planifiée est déclarée dans `vercel.json`. L'accueil et la démo fonctionnent sans aucune de ces variables.

## Envoyer les e-mails depuis son propre domaine

L'e-mail de connexion (lien et code) et les relances partent tous de Resend, par `api/_courriel.ts`. Sans cette étape, Resend n'écrit qu'à l'adresse de son propre compte.

1. Dans Resend, Domains, ajouter un sous-domaine réservé à l'envoi, par exemple `envoi.exemple.fr`. Copier chez le gestionnaire du domaine les enregistrements SPF et DKIM affichés, puis attendre l'état « Verified ».
2. Ajouter l'enregistrement DMARC : type `TXT`, nom `_dmarc.envoi`, valeur `v=DMARC1; p=none;`. Passer à `p=quarantine` après quelques semaines sans problème.
3. Dans Vercel, `RESEND_FROM` prend une adresse de ce sous-domaine, par exemple `relances@envoi.exemple.fr`.
4. Redéployer le site pour que la nouvelle adresse soit prise en compte.
5. Dans Supabase, réglages du fournisseur Email, vérifier que le code expire après 3600 secondes : c'est la durée annoncée à l'artisan. Le site annonce lui-même le nombre de chiffres réglé ici.

Le SMTP et les modèles d'e-mail de Supabase n'ont pas à être configurés. Si Resend ou la fonction SQL `demander_connexion` manque, la page de connexion se rabat sur l'e-mail de Supabase, qui ne contient qu'un lien et n'arrive qu'aux membres du projet.

Limites des demandes de connexion, sur une heure glissante : 3 par adresse sans attente, puis 5 minutes entre deux ; 20 par adresse IP ; 100 pour tout le site. Elles se règlent dans la fonction `demander_connexion`.

## Agences

L'agence se connecte sur `/app`, puis clique sur « Ouvrir l'espace agence » (sur l'écran de création ou dans les réglages). Elle peut créer 5 entreprises. Pour relever cette limite, dans l'éditeur SQL de Supabase :

```sql
update agences set max_entreprises = 20
where proprietaire = (select id from auth.users where email = 'contact@agence.fr');
```

Chaque entreprise a droit à 20 relances par jour (`PLAFOND_JOUR` dans `src/lib/relances.ts`), alors que l'offre gratuite de Resend s'arrête à 100 e-mails par jour pour tout le site : à surveiller avec plusieurs clients.

## Ouvrir le paiement

Tant que `STRIPE_SECRET_KEY` et `STRIPE_PRICE` sont absentes, l'abonnement n'apparaît nulle part et rien ne peut être facturé. Commencer avec les clés de test de Stripe, sur un déploiement de prévisualisation.

1. Dans Stripe, créer un produit à 19 € par mois et copier l'identifiant de son prix (`price_...`) dans `STRIPE_PRICE`.
2. Dans Settings, Billing, Customer portal, activer les factures, le changement de carte et la résiliation.
3. Dans les réglages de facturation, activer l'envoi des factures par e-mail et la limite d'un abonnement par client.
4. Avant de passer aux clés réelles : activité déclarée, SIRET dans les mentions légales, conditions relues par un juriste et acceptées au moment du paiement.

## Ouvrir la signature en ligne

Pendant l'essai, seul un devis dont l'adresse du client est aussi l'adresse de réponse de l'entreprise peut être signé. Après l'avis d'un juriste sur les textes de la page de signature (`src/lib/marque.ts`), la page Confiance et l'information sur la rétractation, passer `SIGNATURE_EN_TEST` à `false` dans `src/lib/signature.ts`. Pour essayer tout le parcours, les réglages de l'espace connecté proposent « Envoyer un devis d'essai ». Les signatures d'essai restent dans la base : les repérer avant, avec `select * from signatures`.
