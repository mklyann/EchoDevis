# Relance de devis

Beaucoup de devis restent sans réponse parce que personne ne relance le client. Cet outil repère les devis en attente, rédige des relances au ton humain et arrête la séquence dès que le client répond.

Il vise les artisans du bâtiment, et les agences qui pourraient le proposer en marque blanche à leurs clients artisans.

L'application a trois parties sur le même domaine :

- `/` : la page d'accueil, qui présente le problème, la vidéo de démo, les chiffres, le cadre légal et les intégrations ;
- `/demo` : la démo publique, sans compte, sur les données fictives d'une entreprise de plomberie ;
- `/app` : l'espace connecté, où chaque entreprise gère ses vrais devis, à son nom et à ses couleurs.

## Ce que fait l'application

- **Séquence de relance** : un devis sans réponse est relancé à J+1, J+3 puis J+7. Après 14 jours sans nouvelles, l'outil propose de le classer.
- **Arrêt sur réponse** : dès que le devis passe en « Accepté », « Refusé » ou « Sans suite », plus aucune relance n'est proposée.
- **Rédaction** : chaque relance reprend le client, les travaux, le montant et la date du devis, et change de ton entre la première et la dernière. Avec une clé API Anthropic, Claude écrit le message ; sinon l'outil utilise ses propres modèles. Chaque message se termine par une ligne de désinscription.
- **Rapport** : devis relancés, réponses obtenues grâce à une relance, devis signés après relance et montant correspondant, plus le taux de réponse par mois et le nombre de relances avant réponse.
- **Démo en direct** : le bouton « Lancer la démo » déroule une séquence complète en accéléré, jusqu'à la réponse du client qui annule la dernière relance.

- **Envoi automatique** (espace connecté) : chaque matin, une tâche planifiée envoie les relances dues, uniquement aux clients qui ont donné leur accord. Les réponses arrivent dans la boîte de l'artisan, et un lien de désinscription signé arrête la séquence d'un clic.

## Architecture

```
supabase/schema.sql      tables, contraintes et règles d'accès par entreprise
api/cron.ts              tâche du matin : relances dues, rédaction, envoi par Resend
api/desinscription.ts    lien de désinscription signé (HMAC)
api/relance.ts           rédaction d'une relance par Claude à la demande
src/lib/relances.ts      calendrier des relances et devis à traiter aujourd'hui
src/lib/modeles.ts       modèles de relance utilisés sans clé API
src/lib/redaction.ts     appel à la fonction serveur, repli sur les modèles
src/lib/stats.ts         indicateurs du rapport et du tableau de bord
src/lib/demo.ts          générateur de devis fictifs
src/lib/db.ts            conversion entre les lignes Supabase et les devis
src/useDevis.ts          démo : état et sauvegarde dans le navigateur
src/useDevisSupabase.ts  espace connecté : lecture et écriture dans Supabase
src/Accueil.tsx, src/Demo.tsx, src/Espace.tsx   les trois parties du site
src/components/          tableau de bord, file de relances, liste, simulation, cadre
```

## Choix techniques

- **Une seule interface pour la démo et le produit.** Les écrans reçoivent leurs données d'un « store » : en démo il vit dans le navigateur (localStorage), dans l'espace connecté il lit et écrit dans Supabase. La démo s'ouvre instantanément, sans compte ni serveur.
- **Supabase pour les comptes et la base.** Connexion par lien e-mail, PostgreSQL, et surtout des règles d'accès (row level security) qui garantissent en base qu'une entreprise ne lit jamais les devis d'une autre : c'est ce qui rend la marque blanche possible sans risque.
- **Vercel Cron pour l'envoi.** Une fonction appelée chaque matin calcule les relances dues avec le même code que l'interface. Une contrainte unique (devis, jour) sert de verrou contre les doubles envois.
- **Une seule fonction serveur, pour la clé API.** La clé Anthropic ne doit jamais arriver dans le navigateur ; la fonction ne reçoit que le prénom, le nom, la ville, les travaux, le montant et la date du devis, jamais l'adresse e-mail.
- **Des modèles de message en secours.** Sans clé, ou si l'API ne répond pas, la relance est quand même proposée. La démo publique fonctionne donc sans frais.
- **Un générateur de données à graine fixe.** Les 70 devis fictifs sont toujours les mêmes, ce qui rend la démo et les tests reproductibles.
- **Envoi par la messagerie de l'artisan.** Le message s'ouvre dans sa boîte mail : il garde la main sur ce qui part en son nom.

## Lancer le projet

```bash
npm install
npm run dev      # http://localhost:5173, relances rédigées avec les modèles
npm test
```

La démo n'a besoin d'aucune variable. Pour l'espace connecté :

1. créer un projet Supabase et exécuter `supabase/schema.sql` dans son éditeur SQL ;
2. dans Supabase, Authentication, URL Configuration : ajouter `https://<votre-domaine>/app` aux adresses de redirection ;
3. définir ces variables dans Vercel :

| Variable | Rôle |
|---|---|
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | connexion du navigateur à Supabase (clés publiques) |
| `SUPABASE_SERVICE_ROLE_KEY` | accès serveur pour la tâche du matin et la désinscription (secrète) |
| `CRON_SECRET` | protège la tâche planifiée et signe les liens de désinscription |
| `APP_URL` | adresse du site, pour construire les liens de désinscription |
| `RESEND_API_KEY`, `RESEND_FROM` | envoi des e-mails depuis un domaine vérifié chez Resend |
| `ANTHROPIC_API_KEY` | rédaction par Claude (facultatif : sans elle, les modèles intégrés sont utilisés) |

## Tests

15 tests Vitest couvrent :

- le calendrier : première relance à J+1, passage à la relance suivante, retard, proposition de classement après 14 jours ;
- l'arrêt de la séquence pour un devis accepté, refusé, classé ou désinscrit ;
- la conversion entre les lignes de la base et les devis ;
- les indicateurs du rapport (taux, devis signés après relance, délais, montants) ;
- les modèles de message (personnalisation, trois tons différents, ligne de désinscription) ;
- la cohérence des données de démo (dates, relances toujours avant la réponse).

## Limites connues

- Les réponses des clients ne sont pas lues automatiquement : l'artisan indique qu'un client a répondu, ce qui arrête la séquence. La lecture de la boîte mail est la prochaine étape.
- L'envoi automatique demande un domaine vérifié chez Resend. Pas de relance par SMS.
- Un compte correspond à une entreprise : pas encore d'équipe ni d'espace agence regroupant plusieurs clients.
- L'espace connecté a été vérifié à la main sur un vrai projet Supabase (connexion, ajout de devis et de relances, refus d'écrire chez une autre entreprise). La tâche planifiée et la désinscription n'ont pas encore été essayées en conditions réelles.
- Les chiffres affichés viennent de données fictives : ils montrent le calcul, pas un résultat mesuré chez un client.
- Les mentions légales (consentement, désinscription) sont à faire valider par un juriste avant un usage réel.
