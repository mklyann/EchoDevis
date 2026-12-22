# Déployer l'espace connecté

1. Créer un projet Supabase (région Europe) et exécuter `supabase/schema.sql` dans son éditeur SQL. Pour mettre à jour une base plus ancienne, exécuter `supabase/mise-a-jour.sql`.
2. Dans Supabase, Authentication, URL Configuration, ajouter `https://<votre-domaine>/app` aux adresses de redirection.
3. Importer le dépôt dans Vercel et définir ces variables :

| Variable | Rôle |
|---|---|
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | connexion du navigateur à Supabase (clés publiques) |
| `SUPABASE_SERVICE_ROLE_KEY` | accès serveur pour la tâche du matin et la désinscription (secrète) |
| `CRON_SECRET` | protège la tâche planifiée |
| `APP_URL` | adresse du site, pour construire les liens de désinscription |
| `RESEND_API_KEY`, `RESEND_FROM` | envoi des e-mails depuis un domaine vérifié chez Resend |
| `STRIPE_SECRET_KEY`, `STRIPE_PRICE` | paiement (facultatives, voir plus bas) |
| `ANTHROPIC_API_KEY` | rédaction par Claude (facultative) |

La tâche planifiée est déclarée dans `vercel.json`. L'accueil et la démo fonctionnent sans aucune de ces variables.

## Envoyer les e-mails depuis son propre domaine

Sans cette étape, Supabase n'envoie les e-mails de connexion qu'aux membres du projet, à raison de 2 par heure.

1. Dans Resend, Domains, ajouter un sous-domaine réservé à l'envoi, par exemple `envoi.exemple.fr`. Copier chez le gestionnaire du domaine les enregistrements SPF et DKIM affichés, puis attendre l'état « Verified ».
2. Ajouter l'enregistrement DMARC : type `TXT`, nom `_dmarc.envoi`, valeur `v=DMARC1; p=none;`. Passer à `p=quarantine` après quelques semaines sans problème.
3. Dans Vercel, `RESEND_FROM` prend une adresse de ce sous-domaine, par exemple `relances@envoi.exemple.fr`.
4. Dans Supabase, Authentication, Emails, SMTP Settings, activer le SMTP personnalisé : hôte `smtp.resend.com`, port `465`, utilisateur `resend`, mot de passe : une clé API Resend. La limite passe à 30 e-mails par heure et se règle dans Rate Limits.
5. Dans Authentication, Emails, coller ce modèle dans « Magic link » et dans « Confirm signup », avec l'objet `Votre connexion à ÉchoDevis` :

```html
<p>Bonjour,</p>
<p><a href="{{ .ConfirmationURL }}">Se connecter à ÉchoDevis</a></p>
<p>Ou recopiez ce code sur la page de connexion : <strong>{{ .Token }}</strong></p>
<p>Le lien et le code sont valables une heure. Si vous n'avez rien demandé, ignorez ce message.</p>
```

6. Dans les réglages du fournisseur Email, vérifier que le code fait 6 chiffres.
7. Ajouter dans la page Confidentialité que Resend envoie aussi les e-mails de connexion.

## Ouvrir le paiement

Tant que `STRIPE_SECRET_KEY` et `STRIPE_PRICE` sont absentes, l'abonnement n'apparaît nulle part et rien ne peut être facturé. Commencer avec les clés de test de Stripe, sur un déploiement de prévisualisation.

1. Dans Stripe, créer un produit à 19 € par mois et copier l'identifiant de son prix (`price_...`) dans `STRIPE_PRICE`.
2. Dans Settings, Billing, Customer portal, activer les factures, le changement de carte et la résiliation.
3. Dans les réglages de facturation, activer l'envoi des factures par e-mail et la limite d'un abonnement par client.
4. Avant de passer aux clés réelles : activité déclarée, SIRET dans les mentions légales, conditions relues par un juriste et acceptées au moment du paiement.
