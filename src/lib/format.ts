import type { Devis } from "./types.js";

// L'espace fine du navigateur se voit à peine : « 1640 € ». L'espace insécable ordinaire la remplace.
export const formatEuros = (n: number, decimales = 0) =>
  n.toLocaleString("fr-FR", { style: "currency", currency: "EUR", minimumFractionDigits: decimales, maximumFractionDigits: decimales }).replace(/\u202f/g, "\u00a0");
export const formatPercent = (ratio: number) => `${Math.round(ratio * 100)} %`;
export const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? "s" : ""}`;

// « yann », « YANN » ou « JeanPierre » saisis trop vite deviennent « Yann » et « Jean Pierre ». Une casse déjà mixte est gardée : McDonald, DeLuca.
// Dans un nom à moitié en minuscules, « Yann moukoulou », seules les particules le restent.
const PARTICULES = /^(de|du|des|la|le|les|et|van|von|der|da|di|dos|en|sur|sous|aux?|d'.*|l'.*)$/;
const uneSeuleCasse = (s: string) => s === s.toLowerCase() || s === s.toUpperCase();
export function nomPropre(brut: string) {
  const s = brut.replace(/\s+/g, " ").trim();
  return uneSeuleCasse(s) ? s.toLowerCase().replace(/(^|[\s'’-])(\p{L})/gu, (_, avant, lettre) => avant + lettre.toUpperCase()) : s.replace(/(?<=^|[\s-])\p{Ll}[\p{Ll}'’]*(?=$|[\s-])/gu, (mot) => (PARTICULES.test(mot.replace("’", "'")) ? mot : mot[0].toUpperCase() + mot.slice(1)));
}
export const prenomPropre = (brut: string) => nomPropre(brut.replace(/(\p{Ll}{2})(\p{Lu}\p{Ll})/gu, "$1 $2"));
// « aix-en-provence » devient « Aix-en-Provence », « NEUILLY SUR SEINE » devient « Neuilly sur Seine ».
export const villePropre = (brut: string) =>
  nomPropre(brut).replace(/(?<=[\s-])(?:(?:De|Du|Des|La|Le|Les|Lès|En|Et|Sur|Sous|Aux?|À)(?=[\s-])|[DL](?=['’]))/g, (mot) => mot.toLowerCase());
export const nomClient = ({ client }: Pick<Devis, "client">) => `${prenomPropre(client.prenom)} ${nomPropre(client.nom)}`.trim();

// « rénovationsalle de bain » devient « Rénovation salle de bain ».
// shortcut: seuls ces couples de mots collés sont séparés, compléter la liste quand un artisan en signale d'autres.
const COLLES =
  /(?<!\p{L})(rénovation|renovation|installation|remplacement|réfection|refection|réparation|reparation|création|creation|construction|isolation|peinture|pose|entretien|dépannage|depannage)(salles?|cuisines?|toitures?|façades?|facades?|chauffe|chaudières?|combles|plafonds?|murs?|carrelages?|parquets?|fenêtres?|portes?|électrique|escaliers?|terrasses?|salons?|chambres?|robinets?|radiateurs?|douches?|baignoires?|volets?|de|du|des)(?!\p{L})/giu;
export function travauxPropre(brut: string) {
  const s = brut.replace(/\s+/g, " ").trim().replace(COLLES, "$1 $2");
  return s.charAt(0).toUpperCase() + s.slice(1);
}
