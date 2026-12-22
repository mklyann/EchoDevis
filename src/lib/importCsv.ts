import { travauxPropre } from "./format.js";
import { Devis } from "./types.js";
import { cleClient } from "./relances.js";
import { sansAccent } from "./recherche.js";

export type LigneImport = { ligne: number; client: string; devis?: Devis; doublon?: boolean; raisons: string[] };

export const MODELE_CSV = [
  "Nom du client;Prénom;E-mail;Travaux;Montant;Date d'envoi;Accord de relance",
  "Lopez;Nadia;nadia.lopez@exemple.fr;Remplacement d'un chauffe-eau;1640,00;15/12/2026;oui",
  "Petit;Marc;marc.petit@exemple.fr;Recherche de fuite;320,00;18/12/2026;non",
].join("\r\n");

const MAX_LIGNES = 500;

// Les premiers mots qui correspondent gagnent : « prénom » est donc testé avant « nom ».
const COLONNES: [string, RegExp][] = [
  ["prenom", /^prenom/],
  ["email", /mail/],
  ["accord", /accord|consentement/],
  ["date", /date/],
  ["montant", /montant|total|prix/],
  ["travaux", /travaux|objet|description/],
  ["ville", /ville/],
  ["numero", /numero|^n°/],
  ["nom", /nom|client/],
];
const OBLIGATOIRES: Record<string, string> = {
  nom: "nom du client",
  email: "e-mail",
  travaux: "travaux",
  montant: "montant",
  date: "date d'envoi",
  accord: "accord de relance",
};

// Excel en français enregistre souvent en Windows-1252 et non en UTF-8.
export function decoder(octets: ArrayBuffer) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(octets);
  } catch {
    return new TextDecoder("windows-1252").decode(octets);
  }
}

function cellules(texte: string) {
  const premiere = texte.split(/\r?\n/, 1)[0];
  const separateur = [";", "\t", ","].reduce((a, b) => (premiere.split(b).length > premiere.split(a).length ? b : a));
  const lignes: string[][] = [[""]];
  let guillemets = false;
  for (let i = 0; i < texte.length; i++) {
    const c = texte[i];
    const ligne = lignes[lignes.length - 1];
    if (guillemets) {
      if (c !== '"') ligne[ligne.length - 1] += c;
      else if (texte[i + 1] === '"') ligne[ligne.length - 1] += texte[++i];
      else guillemets = false;
    } else if (c === '"' && ligne[ligne.length - 1] === "") guillemets = true;
    else if (c === separateur) ligne.push("");
    else if (c === "\n") lignes.push([""]);
    else if (c !== "\r") ligne[ligne.length - 1] += c;
  }
  return lignes.map((l) => l.map((v) => v.trim()));
}

export function lireMontant(v: string) {
  const s = v.replace(/[\s€]|eur(os?)?$/gi, "");
  if (!/^\d[\d.,]*$/.test(s)) return null;
  // Un séparateur suivi d'un ou deux chiffres à la fin marque les centimes, les autres séparent les milliers.
  const [, entier, centimes = "0"] = s.match(/^(.*?)(?:[.,](\d{1,2}))?$/)!;
  const n = Number(`${entier.replace(/[.,]/g, "")}.${centimes}`);
  return n > 0 && n < 1e8 ? n : null;
}

export function lireDate(v: string) {
  const fr = v.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})$/);
  const iso = v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!fr && !iso) return null;
  const [a, m, j] = fr ? [fr[3].padStart(4, "20"), fr[2].padStart(2, "0"), fr[1].padStart(2, "0")] : iso!.slice(1);
  const date = `${a}-${m}-${j}`;
  const lue = new Date(`${date}T00:00:00Z`);
  return !isNaN(lue.getTime()) && lue.toISOString().slice(0, 10) === date ? date : null;
}

export function numeroSuivant(numeros: string[], today: string) {
  const max = numeros.reduce((m, n) => Math.max(m, Number(n.match(/^D-\d{4}-(\d+)$/)?.[1] ?? 0)), 100);
  return `D-${today.slice(0, 4)}-${String(max + 1).padStart(4, "0")}`;
}

// Même client, même montant, même date : le même devis.
export const cleDevis = (d: Devis) => `${cleClient(d)}|${d.montant}|${d.dateEnvoi}`;

// Lève une erreur lisible si le fichier entier est inutilisable, sinon juge chaque ligne.
export function analyserCsv(texte: string, existants: Devis[], today: string): LigneImport[] {
  const [titres, ...lignes] = cellules(texte.replace(/^\uFEFF/, ""));
  const colonnes = titres.map((t) => COLONNES.find(([, motif]) => motif.test(sansAccent(t)))?.[0]);
  const manquantes = Object.keys(OBLIGATOIRES).filter((c) => !colonnes.includes(c));
  if (manquantes.length) throw new Error(`Colonnes introuvables : ${manquantes.map((c) => OBLIGATOIRES[c]).join(", ")}. Partez du modèle CSV.`);

  const remplies = lignes.map((valeurs, i) => ({ valeurs, ligne: i + 2 })).filter((l) => l.valeurs.some(Boolean));
  if (!remplies.length) throw new Error("Le fichier ne contient aucun devis.");
  if (remplies.length > MAX_LIGNES) throw new Error(`Le fichier contient ${remplies.length} devis. Importez-en ${MAX_LIGNES} au maximum à la fois.`);

  const connus = new Set(existants.filter((d) => !d.supprimeLe).map(cleDevis));
  const numeros = existants.map((d) => d.numero);

  return remplies.map(({ valeurs, ligne }) => {
    const v = (nom: string) => valeurs[colonnes.indexOf(nom)] ?? "";
    const client = `${v("prenom")} ${v("nom")}`.trim();
    const montant = lireMontant(v("montant"));
    const dateEnvoi = lireDate(v("date"));
    const accord = sansAccent(v("accord"));

    const raisons: string[] = [];
    if (!v("nom")) raisons.push("nom manquant");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v("email"))) raisons.push(v("email") ? "e-mail invalide" : "e-mail manquant");
    if (!v("travaux")) raisons.push("travaux manquants");
    if (montant === null) raisons.push(v("montant") ? "montant illisible" : "montant manquant");
    if (!dateEnvoi) raisons.push(v("date") ? "date illisible" : "date manquante");
    else if (dateEnvoi > today) raisons.push("date dans le futur");
    if (!["oui", "o", "non", "n", ""].includes(accord)) raisons.push("accord illisible (oui ou non)");
    if (raisons.length) return { ligne, client, raisons };

    const devis: Devis = {
      id: crypto.randomUUID(),
      numero: v("numero") || numeroSuivant(numeros, today),
      client: { prenom: v("prenom"), nom: v("nom"), email: v("email"), ville: v("ville") },
      travaux: travauxPropre(v("travaux")),
      montant: montant!,
      dateEnvoi: dateEnvoi!,
      statut: "en_attente",
      relances: [],
      consentement: accord.startsWith("o"),
    };
    if (connus.has(cleDevis(devis))) return { ligne, client, doublon: true, raisons: ["même client, même montant, même date"] };
    connus.add(cleDevis(devis));
    numeros.push(devis.numero);
    if (!devis.consentement) raisons.push(`${accord ? "Pas d'accord" : "Accord absent"} : importé, mais jamais relancé`);
    return { ligne, client, devis, raisons };
  });
}
