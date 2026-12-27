// Comme dans les conditions d'utilisation : HT partout où un prix d'ÉchoDevis est écrit.
export const TVA = "TVA non applicable, article 293 B du CGI.";

// Pourquoi deux prix : la même phrase sous les cartes de tarifs et sur la page des agences.
export const DEUX_TARIFS =
  "Un artisan qui s'abonne directement paiera 19\u00a0€ HT par mois pour son entreprise. Une agence paiera à partir de 15\u00a0€ HT par mois pour chaque entreprise cliente dont elle gère les relances, puis fixera elle-même son prix de revente.";

// « À partir de » appelle une explication partout où le prix des agences est détaillé.
export const A_PARTIR_DE =
  "«\u00a0À partir de\u00a0» veut dire que 15\u00a0€ HT est le prix le plus bas prévu. Votre prix exact vous est donné avant toute facturation, et rien n'est facturé sans votre accord.";

// Affichées sur l'accueil et la page des tarifs, qui seule les donne aussi aux moteurs de recherche.
export const QUESTIONS: [string, string][] = [
  ["Que comprend la phase de test gratuite ?", "Tout l'outil : relances validées ou automatiques, import PDF et CSV, journal, désinscription. La limite est de 20 e-mails de relance par jour et par entreprise, devis d'essai compris."],
  ["Que se passe-t-il à la fin du test ?", "Vous êtes prévenu avant. Rien n'est facturé sans votre accord, et vous pouvez arrêter et supprimer votre compte."],
  ["La signature en ligne est-elle comprise ?", "Elle est encore à l'essai : seul un devis que vous vous adressez à vous-même peut être signé. Elle s'ouvrira à vos clients après l'avis d'un juriste."],
  ["Et pour une agence qui gère plusieurs artisans ?", "Le tarif partenaire prévu commence à 15 € HT par entreprise cliente et par mois, contre 19 € HT pour un artisan qui s'abonne directement. L'agence gère elle-même les relances et fixe son prix de revente. Le pilote est gratuit."],
];
