import type { PDFDocumentProxy } from "pdfjs-dist";
import { lireDate, lireMontant } from "./importCsv.js";

export type Mot = { str: string; x: number; y: number; largeur: number; hauteur: number; page: number };
type Cellule = { texte: string; x: number; fin: number; y: number; page: number };

export type ChampsPdf = Partial<Record<"prenom" | "nom" | "email" | "ville" | "travaux" | "montant" | "dateEnvoi" | "numero", string>>;

const TAILLE_MAX = 3 * 1024 * 1024;

const MOIS = ["janvier", "fevrier", "mars", "avril", "mai", "juin", "juillet", "aout", "septembre", "octobre", "novembre", "decembre"];
const simple = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/’/g, "'").toLowerCase();

const CLIENT = /^(client|destinataire|adresse a|adresse de facturation|facture a|devis pour|a l'attention de|maitre d'ouvrage|coordonnees (du )?client|informations client)\b(?! n)[^:]{0,12}:?\s*/;
const CIVILITE = /^(M\.|Mr\.?|Mme|Mlle|Monsieur|Madame)(\s+(et|ou|&)\s+(M\.|Mr\.?|Mme|Monsieur|Madame))?\s+/;
const SOCIETE = /\b(sci|sarl|sas|sasu|eurl|sa|syndic|copropriete|residence|mairie|association|societe)\b/;
const EMAIL = /[^\s@:;,<>()]+@[^\s@:;,<>()]+\.[a-z]{2,}/i;
const MONTANT = /\d{1,3}(?:[ \u00a0\u202f.]\d{3})+(?:[.,]\d{1,2})?(?!\d)|\d+(?:[.,]\d{1,2})?(?!\d)/g;

// Un PDF place chaque bout de texte à part. On rassemble ce qui se touche, sans mélanger deux colonnes.
function cellules(mots: Mot[]): Cellule[] {
  const lignes: Mot[][] = [];
  for (const m of [...mots].filter((m) => m.str.trim()).sort((a, b) => a.page - b.page || b.y - a.y || a.x - b.x)) {
    const ligne = lignes.at(-1);
    if (ligne && ligne[0].page === m.page && Math.abs(ligne[0].y - m.y) <= 3) ligne.push(m);
    else lignes.push([m]);
  }
  return lignes.flatMap((ligne) => {
    const suite: Cellule[] = [];
    for (const m of ligne.sort((a, b) => a.x - b.x)) {
      const c = suite.at(-1);
      const ecart = c ? m.x - c.fin : Infinity;
      if (c && ecart < m.hauteur) {
        c.texte += (ecart > m.hauteur * 0.12 ? " " : "") + m.str;
        c.fin = m.x + m.largeur;
      } else suite.push({ texte: m.str, x: m.x, fin: m.x + m.largeur, y: ligne[0].y, page: m.page });
    }
    return suite.map((c) => ({ ...c, texte: c.texte.replace(/\s+/g, " ").trim() }));
  });
}

function dateDans(texte: string) {
  const chiffres = texte.match(/\b\d{1,2}[/.-]\d{1,2}[/.-](?:\d{4}|\d{2})\b/);
  if (chiffres) return lireDate(chiffres[0]);
  const lettres = simple(texte).match(/\b(\d{1,2})(?:er)?\s+([a-z]+)\s+(\d{4})\b/);
  const mois = lettres ? MOIS.indexOf(lettres[2]) + 1 : 0;
  return mois ? lireDate(`${lettres![1]}/${mois}/${lettres![3]}`) : null;
}

function separerNom(brut: string): ChampsPdf {
  const nom = brut.replace(CIVILITE, "").trim();
  const mots = nom.split(" ");
  if (SOCIETE.test(simple(nom)) || mots.length < 2 || /\s(et|&)\s/.test(brut)) return { nom };
  // « DUPONT Jean » : le mot en capitales est le nom de famille.
  const capitales = (m: string) => m.length > 1 && m === m.toUpperCase();
  const debut = mots.findIndex((m) => !capitales(m));
  return debut > 0 ? { prenom: mots.slice(debut).join(" "), nom: mots.slice(0, debut).join(" ") } : { prenom: mots[0], nom: mots.slice(1).join(" ") };
}

// Sans étiquette ni civilité, beaucoup de logiciels écrivent l'adresse du client à droite, sous l'en-tête : on remonte depuis son code postal.
function hautDuBlocClient(cases: Cellule[]) {
  let haut = cases.find((c) => c.page === 1 && c.x > 250 && /^\d{5}\s+\D/.test(c.texte));
  for (let suivant = haut; suivant; ) {
    haut = suivant;
    suivant = cases.find((c) => c.page === 1 && Math.abs(c.x - haut!.x) < 6 && c.y > haut!.y && c.y - haut!.y < 20 && !/devis|date|valable|\d{2}\/\d{2}\//i.test(c.texte));
  }
  return haut;
}

// Le client est sous (ou à droite de) son étiquette, sinon sous la première civilité. L'e-mail n'est pris que là : ailleurs, c'est celui de l'artisan.
function lireClient(cases: Cellule[]): ChampsPdf {
  const depart = cases.find((c) => CLIENT.test(simple(c.texte))) ?? cases.find((c) => CIVILITE.test(c.texte)) ?? hautDuBlocClient(cases);
  if (!depart) return {};
  const etiquette = simple(depart.texte).match(CLIENT);
  const reste = etiquette ? depart.texte.slice(etiquette[0].length) : depart.texte;
  const memeLigne = cases.filter((c) => c.page === depart.page && c.y === depart.y && c.x > depart.x).slice(0, 1).map((c) => c.texte);
  const dessous = cases.filter((c) => c.page === depart.page && c.y < depart.y && depart.y - c.y < 110 && Math.abs(c.x - depart.x) < 40).map((c) => c.texte);
  const bloc = [reste, ...(reste ? [] : memeLigne), ...dessous].filter(Boolean);

  const nom = bloc.find((l) => !/\d|@/.test(l) && !/^(adresse|tel|e-?mail|nom)\b/.test(simple(l))) ?? bloc.find((l) => /^nom\b/i.test(l))?.replace(/^nom\s*:?\s*/i, "");
  return {
    ...(nom && separerNom(nom)),
    email: bloc.join(" ").match(EMAIL)?.[0],
    ville: bloc.join("\n").match(/\b\d{5}\s+([^\d\n,]+)/)?.[1].trim(),
  };
}

function lireTotal(cases: Cellule[]) {
  for (const motif of [/net a payer|total t\.?t\.?c|montant t\.?t\.?c|total general/, /^total( net)?\b(?!.*(h\.?t|tva))/]) {
    for (const c of cases.filter((c) => motif.test(simple(c.texte))).reverse()) {
      const ligne = cases.filter((d) => d.page === c.page && Math.abs(d.y - c.y) <= 3 && d.x >= c.x).map((d) => d.texte).join("  ");
      const valeurs = ligne.replace(/\d+(?:[.,]\d+)?\s*%/g, "").match(MONTANT) ?? [];
      const montant = valeurs.length ? lireMontant(valeurs.at(-1)!) : null;
      if (montant) return String(montant);
    }
  }
}

function lireTravaux(cases: Cellule[]) {
  for (const c of cases) {
    const m = c.texte.match(/^(objet|travaux|nature des travaux|chantier|projet)\s*(?:du devis\s*)?:\s*(.*)$/i);
    if (!m) continue;
    const texte = m[2] || cases.find((d) => d.page === c.page && d.y === c.y && d.x > c.x)?.texte;
    if (texte) return texte;
  }
  const titre = cases.find((c) => /^(designation|description|libelle|prestations?)\b/.test(simple(c.texte)));
  return titre && cases.find((c) => c.page === titre.page && c.y < titre.y && Math.abs(c.x - titre.x) < 60 && /[a-zà-ÿ]{3}/i.test(c.texte))?.texte;
}

export function lireDevis(mots: Mot[], today: string): ChampsPdf {
  const cases = cellules(mots);
  const dates = cases
    // Une date de validité ou de début de chantier n'est pas celle du devis.
    .map((c) => ({ ...c, texte: simple(c.texte).split(/valable|(?:date de )?validite|echeance|debut|jusqu|expir|livraison/)[0] }))
    .map((c) => {
      // « Date : » et sa valeur sont parfois dans deux colonnes.
      const voisine = /^date\b/.test(simple(c.texte)) && !/\d/.test(c.texte) ? cases.find((d) => d.page === c.page && d.y === c.y && d.x > c.x) : undefined;
      return { date: dateDans(voisine?.texte ?? c.texte), titre: /date|devis|fait|le /.test(simple(c.texte)) };
    })
    .filter((d) => d.date && d.date <= today);
  const numero = cases.map((c) => c.texte.match(/devis\s*(?:n\s*[°o]\.?|num[ée]ro|#|:)?\s*:?\s*([A-Z]{0,6}[-_/]?\d[\w/-]*)/i)?.[1]).find((n) => n && !lireDate(n));

  const champs: ChampsPdf = {
    ...lireClient(cases),
    travaux: lireTravaux(cases)?.slice(0, 200),
    montant: lireTotal(cases),
    dateEnvoi: (dates.find((d) => d.titre) ?? dates[0])?.date ?? undefined,
    numero,
  };
  return Object.fromEntries(Object.entries(champs).filter(([, v]) => v));
}

export async function verifierPdf(fichier: File) {
  if (fichier.size > TAILLE_MAX) throw new Error("Ce PDF dépasse 3 Mo. Exportez-le en qualité réduite, puis réessayez.");
  const data = new Uint8Array(await fichier.arrayBuffer());
  if (String.fromCharCode(...data.subarray(0, 5)) !== "%PDF-") throw new Error("Ce fichier n'est pas un PDF.");
  return data;
}

export const PHOTO =
  "C'est une photo ou un scan : le texte ne peut pas être lu. Dans votre logiciel de devis, ouvrez le devis et téléchargez-le en PDF, puis déposez ce fichier ici. Sans logiciel, utilisez « Nouveau devis ».";

// Lit le fichier dans le navigateur : rien n'est envoyé. Lève une erreur lisible s'il est inutilisable.
export async function ouvrirPdf(fichier: File): Promise<Mot[]> {
  const data = await verifierPdf(fichier);
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
  const pdf = await pdfjs.getDocument({ data }).promise.catch((e) => {
    throw new Error(e?.name === "PasswordException" ? "Ce PDF est protégé par un mot de passe." : "Ce PDF est abîmé ou illisible.");
  });
  return motsDuPdf(pdf);
}

export async function motsDuPdf(pdf: PDFDocumentProxy): Promise<Mot[]> {
  const mots: Mot[] = [];
  // Un devis tient en quelques pages : au-delà de 10, le reste est ignoré.
  for (let page = 1; page <= Math.min(pdf.numPages, 10); page++) {
    for (const i of (await (await pdf.getPage(page)).getTextContent()).items)
      if ("str" in i) mots.push({ str: i.str, x: i.transform[4], y: i.transform[5], largeur: i.width, hauteur: i.height || 10, page });
  }
  if (!mots.some((m) => m.str.trim())) throw new Error(PHOTO);
  return mots;
}
