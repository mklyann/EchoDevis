# Relance de devis

Beaucoup de devis restent sans réponse parce que personne ne relance le client. Cet outil repère les devis en attente, rédige des relances au ton humain et arrête la séquence dès que le client répond.

Il vise les artisans du bâtiment, et les agences qui pourraient le proposer en marque blanche à leurs clients artisans. La démo tourne sur les données fictives d'une entreprise de plomberie, sans compte à créer.

## Ce que fait l'application

- **Séquence de relance** : un devis sans réponse est relancé à J+1, J+3 puis J+7. Après 14 jours sans nouvelles, l'outil propose de le classer.
- **Arrêt sur réponse** : dès que le devis passe en « Accepté », « Refusé » ou « Sans suite », plus aucune relance n'est proposée.
- **Rédaction** : chaque relance reprend le client, les travaux, le montant et la date du devis, et change de ton entre la première et la dernière. Avec une clé API Anthropic, Claude écrit le message ; sinon l'outil utilise ses propres modèles. Chaque message se termine par une ligne de désinscription.
- **Rapport** : devis relancés, réponses obtenues grâce à une relance, devis signés après relance et montant correspondant, plus le taux de réponse par mois et le nombre de relances avant réponse.
- **Démo en direct** : le bouton « Lancer la démo » déroule une séquence complète en accéléré, jusqu'à la réponse du client qui annule la dernière relance.

La page « Cadre et limites » de l'application détaille le cadre légal, les intégrations prévues et le traitement des données.

## Architecture

```
api/relance.ts           fonction serveur Vercel : rédaction de la relance par Claude
src/lib/relances.ts      calendrier des relances et devis à traiter aujourd'hui
src/lib/modeles.ts       modèles de relance utilisés sans clé API
src/lib/redaction.ts     appel à la fonction serveur, repli sur les modèles
src/lib/stats.ts         indicateurs du rapport et du tableau de bord
src/lib/demo.ts          générateur de devis fictifs
src/useDevis.ts          état de l'application et sauvegarde dans le navigateur
src/components/          tableau de bord, file de relances, liste, simulation, cadre
```

## Choix techniques

- **React, TypeScript et Vite, sans backend de données.** Les devis restent dans le navigateur (localStorage) : la démo s'ouvre instantanément, sans compte, et aucune donnée client n'est stockée sur un serveur.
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

Pour la rédaction par Claude, définir `ANTHROPIC_API_KEY` dans les variables d'environnement du projet Vercel, ou lancer `vercel dev` en local avec cette variable.

## Tests

13 tests Vitest couvrent :

- le calendrier : première relance à J+1, passage à la relance suivante, retard, proposition de classement après 14 jours ;
- l'arrêt de la séquence pour un devis accepté, refusé ou classé ;
- les indicateurs du rapport (taux, devis signés après relance, délais, montants) ;
- les modèles de message (personnalisation, trois tons différents, ligne de désinscription) ;
- la cohérence des données de démo (dates, relances toujours avant la réponse).

## Limites connues

- Les réponses des clients ne sont pas lues automatiquement : l'artisan indique qu'un client a répondu, ce qui arrête la séquence. La lecture de la boîte mail est la prochaine étape.
- Les e-mails ne partent pas tout seuls et il n'y a pas de relance par SMS.
- Pas de comptes ni de synchronisation entre appareils.
- Les chiffres affichés viennent de données fictives : ils montrent le calcul, pas un résultat mesuré chez un client.
- Les mentions légales (consentement, désinscription) sont à faire valider par un juriste avant un usage réel.
