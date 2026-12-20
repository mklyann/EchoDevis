# Relance de devis

Outil de relance des devis sans réponse, pensé pour les artisans du bâtiment (plomberie, chauffage, rénovation).

Un artisan envoie beaucoup de devis et en relance peu : il manque de temps, ne sait plus lesquels attendent, ou n'ose pas insister. Une partie des chantiers est perdue simplement parce que personne n'a recontacté le client. L'application repère les devis qui attendent une réponse, prépare les relances au bon moment et montre ce qu'elles rapportent.

## Fonctionnement

- **File de relances** : chaque devis en attente suit un calendrier (relance à J+5, J+12 puis J+21). Ceux qui sont dus apparaissent dans la file, avec le retard éventuel. Après trois relances et 30 jours sans réponse, l'application propose de classer le devis.
- **Rédaction** : la relance est rédigée à partir du devis (client, travaux, montant, date d'envoi) et change de ton selon qu'il s'agit de la première, de la deuxième ou de la dernière. Avec une clé API Anthropic, le texte est écrit par Claude ; sans clé, l'application utilise ses propres modèles. Le message reste modifiable avant l'envoi, qui passe par la messagerie de l'artisan.
- **Tableau de bord** : taux de réponse, taux de signature, part des réponses obtenues après une relance, délai moyen de réponse, montant encore en attente, et évolution mois par mois.

## Données

La démo tourne sur 70 devis fictifs générés pour une entreprise de plomberie de la région lyonnaise (noms, adresses et montants inventés). Le générateur est déterministe : le bouton « Réinitialiser » redonne toujours le même jeu de données. Les devis ajoutés à la main sont conservés dans le navigateur (localStorage).

## Stack

React 18, TypeScript, Vite, Vitest. La rédaction par IA passe par une fonction serveur Vercel (`api/relance.ts`) qui appelle l'API Claude avec le SDK officiel ; la clé ne quitte jamais le serveur.

```
api/relance.ts           fonction serveur : rédaction de la relance par Claude
src/lib/relances.ts      calendrier des relances et détection des devis à traiter
src/lib/modeles.ts       modèles de relance utilisés sans clé API
src/lib/stats.ts         indicateurs du tableau de bord
src/lib/demo.ts          générateur de devis fictifs
src/components/          file de relances, tableau de bord, liste et formulaire
```

## Lancer le projet

```bash
npm install
npm run dev      # http://localhost:5173, avec les modèles de relance
npm test
```

Pour tester la rédaction par Claude en local, installer la CLI Vercel puis lancer `vercel dev` avec la variable `ANTHROPIC_API_KEY` définie. En production, il suffit d'ajouter cette variable dans les réglages du projet Vercel.
