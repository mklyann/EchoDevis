import { Devis, Signature } from "./types.js";

// Phase de test : seul un devis adressé à l'entreprise elle-même se signe, jamais celui d'un vrai client.
// À passer à false après la validation d'un juriste, avec les textes de la page Confiance.
export const SIGNATURE_EN_TEST = true;

// Devis fictif que l'artisan s'envoie depuis les réglages : un vrai devis en base, pour essayer la signature et la désinscription jusqu'au bout.
export const PREFIXE_ESSAI = "ESSAI-";
export const estEssai = (d: { numero: string }) => d.numero.startsWith(PREFIXE_ESSAI);

export type LigneDocument = { devis_id: string; nom: string };
export type LigneSignature = { devis_id: string; signataire: string; signe_le: string; ip: string; empreinte: string };

export const signatureOuverte = (emailClient: string, emailEntreprise: string) =>
  !SIGNATURE_EN_TEST || emailClient.trim().toLowerCase() === emailEntreprise.trim().toLowerCase();

const versSignature = (l: LigneSignature): Signature => ({ signataire: l.signataire, signeLe: l.signe_le, ip: l.ip, empreinte: l.empreinte });

// Ajoute à chaque devis son PDF et sa signature. Les tables peuvent manquer tant que la base n'est pas à jour : rien ne change alors.
export function avecSignatures(devis: Devis[], documents: LigneDocument[] | null, signatures: LigneSignature[] | null, emailEntreprise: string): Devis[] {
  const pdf = new Map((documents ?? []).map((l) => [l.devis_id, l.nom]));
  const signes = new Map((signatures ?? []).map((l) => [l.devis_id, versSignature(l)]));
  return devis.map((d) => {
    const ouvert = !signes.has(d.id) && !d.supprimeLe && (d.statut === "en_attente" || d.statut === "repondu");
    const sansSignature = !signatureOuverte(d.client.email, emailEntreprise)
      ? `la signature en ligne est à l'essai, elle ne s'ouvre que si l'e-mail du client est votre adresse de réponse, ${emailEntreprise}`
      : !pdf.has(d.id)
        ? "le PDF du devis n'est pas joint. Joignez-le dans l'onglet Devis, avec « Gérer »"
        : undefined;
    return { ...d, document: pdf.get(d.id), signature: signes.get(d.id), signable: ouvert && !sansSignature, sansSignature: ouvert ? sansSignature : undefined };
  });
}

export const formatHeure = (iso: string) =>
  new Date(iso).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Paris" });
