import { admin } from "./_supabase.js";
import { alerter } from "./_alerte.js";
import { envoyerCourriel } from "./_courriel.js";
import { EtapeSignature, Marque, courrielHtml, pageSignature } from "../src/lib/marque.js";
import { lienSignature } from "../src/lib/modeles.js";
import type { Entreprise } from "../src/lib/db.js";
import { nomPropre, travauxPropre } from "../src/lib/format.js";
import { tamponner } from "./_tampon.js";
import { SIGNATURE_EN_TEST, formatHeure, signatureOuverte } from "../src/lib/signature.js";

const ANONYME: Marque = { nom: "", couleur: "" };
const page = (etape: EtapeSignature, marque = ANONYME, status = 200) =>
  new Response(pageSignature(marque, etape), { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Frame-Options": "DENY" } });
const message = (texte: string, status: number, marque?: Marque) => page({ etape: "message", texte }, marque, status);

const euros = (n: number) => new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(n);
const panne = () => message("Une erreur est survenue, rien n'a été signé. Réessayez plus tard.", 500);

type Ligne = {
  numero: string;
  travaux: string;
  montant: number;
  statut: string;
  supprime_le: string | null;
  client_email: string;
  entreprises: Entreprise;
  documents: { nom: string; empreinte: string } | null;
  signatures: { signataire: string; signe_le: string; numero: string; empreinte: string } | null;
};

async function charger(request: Request) {
  const params = new URL(request.url, "http://localhost").searchParams;
  const id = params.get("d") ?? "";
  const invalide = message("Ce lien n'est pas valide. Répondez à l'e-mail de l'artisan pour en obtenir un nouveau.", 404);
  // Même jeton que la désinscription : l'identifiant du devis, un UUID aléatoire.
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return invalide;

  const db = admin();
  const { data, error } = await db
    .from("devis")
    .select(
      "numero, travaux, montant, statut, supprime_le, client_email, entreprises(*), documents(nom, empreinte), signatures(signataire, signe_le, numero, empreinte)",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) {
    console.error(error);
    return panne();
  }
  const devis = data as unknown as Ligne | null;
  if (!devis?.documents || !signatureOuverte(devis.client_email, devis.entreprises.email_reponse)) return invalide;
  const { nom, couleur, logo_url } = devis.entreprises;
  const marque: Marque = { nom, couleur, logoUrl: logo_url };
  const ouvert = !devis.supprime_le && (devis.statut === "en_attente" || devis.statut === "repondu");
  if (!devis.signatures && !ouvert) return message(`Ce devis n'est plus ouvert à la signature. Contactez ${nom} pour en savoir plus.`, 410, marque);
  return { db, id, devis, document: devis.documents, marque, veutPdf: params.has("pdf"), original: params.has("original") };
}

const lienPdf = (id: string) => `/api/signature?d=${id}&pdf=1`;

const signe = (id: string, s: NonNullable<Ligne["signatures"]>, copie?: string): EtapeSignature => ({
  etape: "signe", numero: s.numero, signataire: nomPropre(s.signataire), signeLe: formatHeure(s.signe_le), lienPdf: lienPdf(id), empreinte: s.empreinte, test: SIGNATURE_EN_TEST, copie,
});

const signer = (id: string, devis: Ligne, empreinte: string, erreur?: string): EtapeSignature => ({
  etape: "signer", numero: devis.numero, travaux: travauxPropre(devis.travaux), montant: euros(Number(devis.montant)), lienPdf: lienPdf(id), empreinte, test: SIGNATURE_EN_TEST, erreur,
});

// Le PDF avec la mention de signature sous chaque page. Un PDF protégé ne se modifie pas : on donne alors l'original.
const pdfSigne = (contenu: string, s: NonNullable<Ligne["signatures"]>) =>
  tamponner(contenu, [
    `Bon pour accord. Signé par ${nomPropre(s.signataire)}, le ${formatHeure(s.signe_le)}${SIGNATURE_EN_TEST ? ". Essai, sans valeur." : ""}`,
    `Signature électronique simple. Empreinte SHA-256 du PDF d'origine : ${s.empreinte}`,
  ]).then(Buffer.from, (erreur) => (console.error(erreur), Buffer.from(contenu, "base64")));

// Ouvrir la page ou le PDF ne signe rien : les antivirus de messagerie ouvrent les liens tout seuls.
export async function GET(request: Request) {
  const c = await charger(request);
  if (c instanceof Response) return c;
  if (!c.veutPdf) return page(c.devis.signatures ? signe(c.id, c.devis.signatures) : signer(c.id, c.devis, c.document.empreinte), c.marque);

  const { data, error } = await c.db.from("documents").select("contenu").eq("devis_id", c.id).single();
  if (error) return panne();
  const { signatures: s } = c.devis;
  return new Response(s && !c.original ? await pdfSigne(data.contenu, s) : Buffer.from(data.contenu, "base64"), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="devis.pdf"; filename*=UTF-8''${encodeURIComponent(c.document.nom)}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(request: Request) {
  const c = await charger(request);
  if (c instanceof Response) return c;
  const { db, id, devis, document, marque } = c;
  if (devis.signatures) return page(signe(id, devis.signatures), marque);

  const f = new URLSearchParams(await request.text());
  const signataire = (f.get("signataire") ?? "").replace(/\s+/g, " ").trim().slice(0, 100);
  if (signataire.length < 2 || f.get("accord") !== "oui") return page(signer(id, devis, document.empreinte, "Indiquez votre nom et cochez la case pour signer."), marque, 400);

  const { data: resultat, error } = await db.rpc("signer_devis", {
    p_devis: id, p_signataire: signataire, p_ip: request.headers.get("x-real-ip") ?? "", p_empreinte: f.get("empreinte") ?? "",
  });
  if (error) {
    console.error(error);
    return panne();
  }
  if (resultat === "change") return page(signer(id, devis, document.empreinte, `${marque.nom} a remplacé le devis entre-temps. Relisez-le avant de signer.`), marque, 409);
  if (resultat === "ferme") return message(`Ce devis n'est plus ouvert à la signature. Contactez ${marque.nom} pour en savoir plus.`, 410, marque);

  const { data: preuve, error: relecture } = await db.from("signatures").select("signataire, signe_le, numero, empreinte, ip, email, travaux, montant").eq("devis_id", id).single();
  if (relecture) {
    console.error(relecture);
    return message("Votre signature est enregistrée. Rouvrez ce lien pour voir le devis signé.", 200, marque);
  }
  // Deux envois du formulaire : le second ne renvoie pas les e-mails.
  if (resultat === "deja") return page(signe(id, preuve), marque);

  const e = devis.entreprises;
  await alerter(db, e, "signature", "un devis est signé", [
    { devisId: id, numero: preuve.numero, texte: `${SIGNATURE_EN_TEST ? "[Essai] " : ""}${nomPropre(preuve.signataire)} a signé le devis ${preuve.numero} le ${formatHeure(preuve.signe_le)}. Les relances sont arrêtées.` },
  ]);
  return page(signe(id, preuve, await envoyerCopie()), marque);

  // La copie part à l'adresse du client : s'il n'a pas signé lui-même, il le découvre.
  async function envoyerCopie() {
    try {
      const { data, error } = await db.from("documents").select("contenu").eq("devis_id", id).single();
      if (error) throw error;
      const texte = [
        ...(SIGNATURE_EN_TEST ? ["Ceci est un essai : cette signature n'engage personne.", ""] : []),
        `Le devis ${preuve!.numero} (${travauxPropre(preuve!.travaux)}, ${euros(Number(preuve!.montant))} TTC) a été signé en ligne par ${nomPropre(preuve!.signataire)} le ${formatHeure(preuve!.signe_le)}.`,
        "",
        "Le devis signé est joint à ce message. Gardez-le.",
        "",
        "Si vous n'êtes pas à l'origine de cette signature, répondez à cet e-mail.",
        "",
        `Empreinte SHA-256 du PDF d'origine : ${preuve!.empreinte}`,
      ].join("\n");
      await envoyerCourriel({
        nom: e.nom, a: preuve!.email, objet: `Devis ${preuve!.numero} signé`, texte, html: courrielHtml(marque, texte, lienSignature(id)), reponse: e.email_reponse,
        pdf: { nom: document.nom, contenu: (await pdfSigne(data.contenu, preuve!)).toString("base64") },
      });
      return `Une copie vous a été envoyée à ${preuve!.email}.`;
    } catch (erreur) {
      console.error(erreur);
      return "La copie par e-mail n'a pas pu être envoyée : téléchargez le devis ci-dessous et gardez-le.";
    }
  }
}
