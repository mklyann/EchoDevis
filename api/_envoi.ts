import type { admin } from "./_supabase.js";
import { envoyerCourriel, raisonEchec } from "./_courriel.js";
import { Alerte } from "./_alerte.js";
import { redigerAvecClaude } from "./_redaction.js";
import { Entreprise, LigneDevis, versDevis } from "../src/lib/db.js";
import { PLAFOND_JOUR, aTraiter, envoisDuJour } from "../src/lib/relances.js";
import { avecLiens, lienDesinscription, lienSignature, relanceModele } from "../src/lib/modeles.js";
import { PREFIXE_ESSAI, avecSignatures, signatureOuverte } from "../src/lib/signature.js";
import { courrielHtml } from "../src/lib/marque.js";
import { nomClient } from "../src/lib/format.js";
import { addDays } from "../src/lib/dates.js";
import { pdfEssai } from "./_pdfEssai.js";
import { Artisan, Brouillon } from "../src/lib/types.js";

export type AvecDevis = Entreprise & { devis: LigneDevis[] };
export const AVEC_DEVIS = "*, devis(*, relances(*))";

// Le serveur est à l'heure UTC : entre minuit et 2 h, sa date serait encore celle de la veille.
export const aujourdhui = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });

const versArtisan = (e: Entreprise): Artisan => ({ entreprise: e.nom, signataire: e.signataire, telephone: e.telephone });

const envoyer = (e: Entreprise, a: string, { objet, texte }: Message, idLien: string, signer?: string) =>
  envoyerCourriel({
    nom: e.nom,
    a,
    objet,
    texte,
    html: courrielHtml({ nom: e.nom, couleur: e.couleur, logoUrl: e.logo_url }, texte, lienDesinscription(idLien), signer),
    reponse: e.email_reponse,
  });

type Message = Pick<Brouillon, "objet" | "texte">;

// Envoie les relances dues aujourd'hui, ou seulement celle du devis demandé, avec le message validé s'il y en a un.
export async function envoyerRelances(db: ReturnType<typeof admin>, e: AvecDevis, today: string, seulement?: string, valide?: Message) {
  const bilan = { envoyees: 0, erreurs: 0, raison: "", plafond: false, echecs: [] as Alerte[] };
  const artisan = versArtisan(e);
  // Le PDF ne sert qu'au lien de signature, impossible sans la nouvelle table : une erreur ici n'empêche pas la relance.
  const { data: documents } = await db.from("documents").select("devis_id, nom").in("devis_id", e.devis.filter((d) => d.statut === "en_attente" && signatureOuverte(d.client_email, e.email_reponse)).map((d) => d.id));
  const tous = avecSignatures(e.devis.map(versDevis), documents, null, e.email_reponse);
  // shortcut: compté avant l'envoi, deux envois simultanés peuvent dépasser le plafond d'une unité. Verrou en base si le plafond devient payant.
  const reste = PLAFOND_JOUR - envoisDuJour(tous, today);

  // aTraiter reçoit tous les devis, clos compris : il écarte ceux à ne pas relancer et limite à une relance par client.
  for (const { devis, action } of aTraiter(tous, today)) {
    if (action.type !== "relance" || (seulement && devis.id !== seulement)) continue;
    if (bilan.envoyees >= reste) {
      bilan.plafond = true;
      break;
    }

    // La ligne sert de verrou : la contrainte unique (devis, date) empêche un double envoi le même jour.
    const message = valide ?? (await redigerAvecClaude(devis, action.numero, artisan).catch(() => null));
    const brouillon = message ? { objet: message.objet, texte: avecLiens(message.texte, devis) } : relanceModele(devis, action.numero, artisan);
    const { data: relance, error: verrou } = await db
      .from("relances")
      .insert({ devis_id: devis.id, date: today, objet: brouillon.objet, texte: brouillon.texte, ...(valide ? { validee: true } : { envoi_auto: true }) })
      .select("id")
      .single();
    if (verrou) {
      if (verrou.code === "23505") continue;
      console.error(verrou);
      bilan.erreurs++;
      bilan.raison = "La base de données n'a pas enregistré l'envoi.";
      continue;
    }

    try {
      await envoyer(e, devis.client.email, brouillon, devis.id, devis.signable ? lienSignature(devis.id) : undefined);
      bilan.envoyees++;
    } catch (erreur) {
      console.error(erreur);
      bilan.erreurs++;
      bilan.raison = raisonEchec(erreur);
      bilan.echecs.push({ devisId: devis.id, numero: devis.numero, texte: `Devis ${devis.numero}, ${nomClient(devis)} : ${bilan.raison}` });
      await db.from("relances").delete().eq("id", relance.id);
      await db.from("devis").update({ echec_le: today, echec_raison: bilan.raison }).eq("id", devis.id);
    }
  }
  return bilan;
}

// Un devis d'essai avec son PDF, envoyé tout de suite à l'adresse de réponse de l'entreprise, jamais à un client.
// C'est un vrai devis en base : signature, désinscription, alertes et journal se vérifient donc jusqu'au bout.
export async function envoyerEssai(db: ReturnType<typeof admin>, e: Entreprise, today: string) {
  // Un seul essai ouvert à la fois : le précédent quitte la liste et ne sera plus relancé.
  const ferme = await db.from("devis").update({ supprime_le: today }).eq("entreprise_id", e.id).eq("statut", "en_attente").is("supprime_le", null).like("numero", `${PREFIXE_ESSAI}%`);
  if (ferme.error) throw ferme.error;

  const heure = new Date().toLocaleTimeString("fr-FR", { timeZone: "Europe/Paris" }).replace(/\D/g, "");
  const { data, error } = await db
    .from("devis")
    .insert({
      entreprise_id: e.id,
      numero: `${PREFIXE_ESSAI}${today.replace(/-/g, "")}-${heure}`,
      client_prenom: "Nadia",
      client_nom: "Lopez",
      client_email: e.email_reponse,
      client_ville: "",
      travaux: "Remplacement d'un chauffe-eau électrique 200 L",
      montant: 1640,
      date_envoi: addDays(today, -1),
      consentement: true,
    })
    .select("*")
    .single();
  if (error) throw error;

  try {
    const devis = { ...versDevis(data as LigneDevis), signable: true };
    const brouillon = relanceModele(devis, 1, versArtisan(e));
    const objet = `[Essai] ${brouillon.objet}`;
    const pdf = await db.from("documents").insert({ devis_id: devis.id, nom: `${devis.numero}.pdf`, contenu: pdfEssai(devis, e.nom) });
    if (pdf.error) throw pdf.error;
    const relance = await db.from("relances").insert({ devis_id: devis.id, date: today, objet, texte: brouillon.texte, validee: true });
    if (relance.error) throw relance.error;
    await envoyer(e, e.email_reponse, { objet, texte: brouillon.texte }, devis.id, lienSignature(devis.id));
  } catch (erreur) {
    await db.from("devis").delete().eq("id", data.id);
    throw erreur;
  }
}
