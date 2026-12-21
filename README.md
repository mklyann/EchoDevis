# ÉchoDevis

Beaucoup de devis restent sans réponse parce que personne ne relance le client. ÉchoDevis repère les devis en attente, prépare des relances écrites comme un artisan les écrirait, et arrête la séquence dès que le client répond.

L'outil s'adresse aux artisans du bâtiment : chaque relance part à son nom, et son espace reprend son logo et sa couleur. Une version pour les agences qui accompagnent plusieurs artisans est prévue.

<p align="center">
  <a href="public/demo.mp4"><img src="docs/sequence.gif" alt="Démo : un clic sur Préparer la relance ouvre une relance déjà rédigée" width="720"></a>
</p>

<p align="center"><a href="public/demo.mp4">Voir la vidéo de présentation complète (34 secondes, réalisée avec HyperFrames à partir des vrais écrans de la démo, musique : Ehrling, « Sommar »)</a></p>

## Sommaire

- [Trois parties, un seul site](#trois-parties-un-seul-site)
- [Fonctionnalités](#fonctionnalités)
- [Captures d'écran](#captures-décran)
- [Architecture](#architecture)
- [Choix techniques](#choix-techniques)
- [Lancer le projet](#lancer-le-projet)
- [Déployer l'espace connecté](#déployer-lespace-connecté)
- [Tests](#tests)
- [Données et sécurité](#données-et-sécurité)
- [Limites connues](#limites-connues)
- [Pistes](#pistes)

## Trois parties, un seul site

| Adresse | Pour qui | Contenu |
|---|---|---|
| `/` | le visiteur, le dirigeant d'agence | le problème, une séquence de relance, un exemple de message, la vidéo, le rapport chiffré |
| `/fonctionnement` | le recruteur, le client prudent | le cadre légal, les intégrations, les données, les limites |
| `/demo` | le recruteur, le prospect | l'outil complet sur 70 devis fictifs d'une entreprise de plomberie, sans compte |
| `/app` | l'entreprise cliente | ses vrais devis, à son nom, avec son logo et sa couleur |

## Fonctionnalités

### Séquence de relance

- Un devis sans réponse est relancé à J+1, J+3 puis J+7 après son envoi.
- Une relance en retard est signalée avec le nombre de jours de retard.
- Après 14 jours sans nouvelles et trois relances, l'outil propose de classer le devis sans suite ou de le marquer accepté.
- La séquence s'arrête dès que le devis passe en « A répondu », « Accepté », « Refusé » ou « Sans suite », ou quand le client se désinscrit. « A répondu » sert aux réponses du type « je réfléchis ».
- Un client reçoit une relance par jour au plus, même s'il a plusieurs devis : le plus ancien passe d'abord, la suivante est décalée au lendemain.
- La date de la prochaine relance est affichée pour chaque devis, avec la liste des relances à venir.
- « Ne pas relancer » arrête les relances d'un devis sans le classer comme perdu, et peut être annulé.
- Un devis enregistré sans l'accord du client pour être recontacté reste suivi mais n'est jamais relancé.

### Rédaction des relances

- Chaque message reprend le prénom du client, le numéro du devis, les travaux, le montant et la date d'envoi.
- Le ton change d'une relance à l'autre : un simple rappel, puis une proposition pour lever un frein (budget, délai, matériaux), puis un dernier message qui annonce le classement du dossier.
- Avec une clé API Anthropic, Claude rédige le message côté serveur. Sans clé, ou si l'API ne répond pas, l'outil utilise ses propres modèles et la relance est quand même proposée.
- L'objet et le texte restent modifiables avant l'envoi.
- Chaque message se termine par un lien de désinscription personnel.

### File « À relancer »

- La liste du jour, triée du devis le plus ancien au plus récent.
- Un bouton prépare une relance, un autre les prépare toutes d'un coup.
- Le message se copie, s'ouvre dans la messagerie de l'artisan, puis se marque comme envoyé.
- « Le client a répondu » et « Ne pas relancer » arrêtent la séquence en un clic. Accepté et Refusé sont dans le menu « Autres actions ».
- La même recherche filtre la file et la liste de tous les devis.

### Tableau de bord et rapport

- En tête, le rapport : devis relancés, réponses obtenues grâce à une relance, devis signés après relance et le montant qu'ils représentent.
- Taux de réponse, taux de signature et montant encore en attente.
- Taux de réponse par mois d'envoi, et nombre de relances reçues avant la réponse.

### Suivi des devis

- La liste de tous les devis, filtrable par statut, avec une recherche par client, numéro ou travaux.
- Chaque changement de statut, relance ou réglage peut être annulé juste après.
- Le statut se change directement dans la liste, avec une couleur par statut, la même partout dans l'outil.
- L'accord du client se modifie après coup, et un devis peut être supprimé avec ses relances.
- Un import CSV avec modèle à télécharger et prévisualisation : lignes valides, lignes rejetées avec la raison, doublons.
- Un formulaire pour ajouter un devis, avec une case pour l'accord du client à être recontacté par e-mail.

### Démo publique

- Aucun compte : les données sont générées dans le navigateur et y restent.
- Le bouton « Lancer une séquence » déroule une séquence complète en accéléré, jusqu'à la réponse de la cliente qui annule la troisième relance.
- Le lien de désinscription fonctionne aussi dans la démo : il ouvre la page que verrait le client et, après confirmation, sort le devis de la file.
- « Aperçu client » montre l'e-mail et la page de désinscription aux couleurs de l'entreprise, avec un choix de couleur.
- « Réinitialiser » remet les données de départ. Le générateur utilise une graine fixe, donc la démo affiche toujours les mêmes devis.

### Espace connecté (marque blanche)

- Connexion par lien envoyé par e-mail, sans mot de passe.
- À la première connexion, l'entreprise renseigne son nom, le signataire, son téléphone, l'adresse qui reçoit les réponses, son logo et sa couleur. L'interface prend cette couleur et affiche ce logo.
- Chaque entreprise ne voit que ses propres devis, et la base l'impose elle-même.
- Envoi automatique, si l'entreprise l'active : chaque matin à 7 h (UTC), une tâche envoie les relances dues, seulement aux clients qui ont donné leur accord. Le message part au nom de l'entreprise et les réponses arrivent dans sa boîte.
- Chaque relance, préparée à la main ou envoyée automatiquement, contient un lien de désinscription, sans compte. L'ouvrir ne change rien, car des antivirus de messagerie le font à la place du client : il confirme, pour ce devis ou pour tous ceux de l'entreprise.
- Les e-mails automatiques et la page de désinscription portent le nom, le logo et la couleur de l'entreprise, sans mention d'ÉchoDevis.
- Les réglages se modifient à tout moment, et le compte se supprime avec toutes ses données.

## Captures d'écran

| Page d'accueil | Tableau de bord de la démo |
|---|---|
| ![Page d'accueil](docs/accueil.png) | ![Tableau de bord](docs/tableau-de-bord.png) |

Une relance préparée dans la file du jour :

![Relance préparée](docs/relance.png)

## Architecture

```
supabase/schema.sql      tables, contraintes, règles d'accès par entreprise
api/cron.ts              tâche du matin : relances dues, rédaction, envoi par Resend
api/desinscription.ts    lien de désinscription (l'identifiant aléatoire du devis sert de jeton)
api/compte.ts            suppression du compte et de ses données
src/lib/marque.ts        e-mail et page de désinscription aux couleurs de l'entreprise
src/lib/importCsv.ts     lecture et contrôle d'un fichier de devis
api/relance.ts           rédaction d'une relance par Claude, à la demande
api/_redaction.ts        appel à l'API Claude, partagé par les deux fonctions
src/lib/relances.ts      calendrier des relances et devis à traiter aujourd'hui
src/lib/modeles.ts       modèles de relance utilisés sans clé API
src/lib/redaction.ts     appel à la fonction serveur, repli sur les modèles
src/lib/stats.ts         indicateurs du rapport et du tableau de bord
src/lib/demo.ts          générateur de devis fictifs
src/lib/db.ts            conversion entre les lignes Supabase et les devis
src/useDevis.ts          démo : état et sauvegarde dans le navigateur
src/useDevisSupabase.ts  espace connecté : lecture et écriture dans Supabase
src/Accueil.tsx          page d'accueil
src/Demo.tsx             démo publique
src/DemoDesinscription.tsx  page de désinscription de la démo
src/Espace.tsx           connexion, création de l'entreprise, espace connecté
src/components/          tableau de bord, file de relances, liste, formulaire, simulation, cadre
```

Pile technique : React 18, TypeScript, Vite, Vitest, Supabase (PostgreSQL et authentification), fonctions serverless et tâche planifiée Vercel, Resend pour l'envoi, API Claude pour la rédaction.

## Choix techniques

### Une seule interface pour la démo et le produit

Les écrans reçoivent leurs données d'un « store » qui expose la liste des devis et quelques opérations (ajouter, relancer, changer le statut, régler, supprimer). En démo, il vit dans le navigateur (localStorage). Dans l'espace connecté, il lit et écrit dans Supabase. La démo s'ouvre donc tout de suite, sans compte ni serveur, et montre exactement les écrans du produit.

### Supabase pour les comptes et la base

La connexion par lien e-mail évite de gérer des mots de passe. Les règles d'accès de PostgreSQL (row level security) garantissent qu'une entreprise ne lit jamais les devis d'une autre, même en cas d'erreur dans l'interface. C'est ce qui permet la marque blanche.

### Vercel Cron pour l'envoi

La tâche du matin calcule les relances dues avec le même code que l'interface. Une contrainte unique (devis, jour) en base sert de verrou contre les doubles envois. Si l'envoi échoue, la ligne est retirée et la relance repartira le lendemain.

### Une fonction serveur pour garder la clé API secrète

La clé Anthropic ne quitte jamais le serveur. La fonction ne reçoit que le prénom, le nom, la ville, les travaux, le montant et la date du devis, jamais l'adresse e-mail du client.

### Des modèles de message en secours

Sans clé, ou si l'API ne répond pas, l'artisan a quand même une relance prête. La démo publique ne coûte donc rien à faire tourner.

### L'artisan garde la main

Dans la démo, le message s'ouvre dans sa messagerie et il l'envoie lui-même. L'envoi automatique de l'espace connecté est une option qu'il active.

## Lancer le projet

```bash
npm install
npm run dev      # http://localhost:5173
npm test
npm run build
```

La page d'accueil et la démo n'ont besoin d'aucune variable. En local, les relances sont rédigées avec les modèles intégrés.

## Déployer l'espace connecté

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

La tâche planifiée est déclarée dans `vercel.json`.

## Tests

35 tests Vitest :

- le calendrier : première relance à J+1, passage à la relance suivante, calcul du retard, classement proposé après 14 jours ;
- une relance par jour et par client, le devis le plus ancien d'abord ;
- la désinscription : ouvrir le lien ne change rien, confirmer arrête le devis, l'option globale vise tous les devis du client dans l'entreprise ;
- l'import CSV : un fichier de 10 lignes donne 7 devis, 2 rejets avec leur raison et 1 doublon, et aucun devis sans accord n'est relancé ;
- l'e-mail et la page de désinscription : saisies de l'entreprise neutralisées, aucune mention d'ÉchoDevis ;
- l'arrêt de la séquence pour un devis accepté, refusé, classé ou désinscrit ;
- la conversion entre les lignes de la base et les devis ;
- les indicateurs du rapport : taux, devis signés après relance, montants ;
- les modèles de message : personnalisation, trois tons différents, ligne de désinscription ;
- la cohérence des données de démo : dates plausibles, relances toujours avant la réponse.

L'espace connecté a aussi été vérifié à la main sur un vrai projet Supabase : connexion, création de l'entreprise, ajout de devis et de relances, changement de statut, refus d'écrire dans une autre entreprise et refus de lire sans être connecté.

## Données et sécurité

- Dans la démo, les devis restent dans le navigateur et ne sont envoyés nulle part.
- Dans l'espace connecté, ils sont stockés dans PostgreSQL chez Supabase, hébergé en Europe. Les règles d'accès en base limitent chaque compte aux données de son entreprise, et supprimer un compte supprime toutes ses données.
- L'adresse e-mail du client n'est jamais transmise à l'API Claude.
- Les relances automatiques ne partent qu'aux clients qui ont donné leur accord. Trois relances au maximum, puis le devis est classé.

## Limites connues

- Les réponses des clients ne sont pas lues automatiquement : l'artisan indique qu'un client a répondu, et la séquence s'arrête. Une désinscription, elle, l'arrête toute seule.
- La tâche du matin et la désinscription n'ont pas encore tourné en conditions réelles, faute de domaine d'envoi vérifié.
- Pas de relance par SMS.
- Un compte correspond à une entreprise : pas encore de gestion d'équipe ni d'espace agence regroupant plusieurs clients.
- Les chiffres affichés viennent de données fictives. Ils montrent le calcul, pas un résultat mesuré chez un client.
- Les mentions sur le consentement et la désinscription sont à faire valider par un juriste avant un usage réel.

## Pistes

- Lire les réponses dans la boîte mail (API Gmail et Microsoft Graph) pour arrêter la séquence sans clic.
- Importer les devis directement depuis les logiciels de devis (Obat, Tolteck, Axonaut), sans passer par un fichier.
- Mettre à jour le CRM (HubSpot, Pipedrive) quand un devis est signé.
- Un espace agence qui regroupe plusieurs entreprises clientes.

## Licence

Code publié pour consultation. Tous droits réservés : sa réutilisation, sa copie ou sa revente demandent l'accord de l'auteur.
