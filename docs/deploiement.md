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
| `ANTHROPIC_API_KEY` | rédaction par Claude (facultative) |

La tâche planifiée est déclarée dans `vercel.json`. L'accueil et la démo fonctionnent sans aucune de ces variables.
