import type { admin } from "./_supabase.js";
import { envoyerCourriel, raisonEchec } from "./_courriel.js";
import { Alerte } from "./_alerte.js";
import { redigerAvecClaude } from "./_redaction.js";
import { Entreprise, LigneDevis, versDevis } from "../src/lib/db.js";
import { PLAFOND_JOUR, aTraiter, envoisDuJour } from "../src/lib/relances.js";
import { desinscription, lienDesinscription, relanceModele } from "../src/lib/modeles.js";
import { NUMERO_TEST, courrielHtml } from "../src/lib/marque.js";
import { nomClient } from "../src/lib/format.js";
import { addDays } from "../src/lib/dates.js";
import { Artisan, Brouillon, Devis } from "../src/lib/types.js";

export type AvecDevis = Entreprise & { devis: LigneDevis[] };
export const AVEC_DEVIS = "*, devis(*, relances(*))";

// Le serveur est à l'heure UTC : entre minuit et 2 h, sa date serait encore celle de la veille.
export const aujourdhui = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });

const versArtisan = (e: Entreprise): Artisan => ({ entreprise: e.nom, signataire: e.signataire, telephone: e.telephone });

const envoyer = (e: Entreprise, a: string, { objet, texte }: Message, idLien: string) =>
  envoyerCourriel({
    nom: e.nom,
    a,
    objet,
    texte,
    html: courrielHtml({ nom: e.nom, couleur: e.couleur, logoUrl: e.logo_url }, texte, lienDesinscription(idLien)),
    reponse: e.email_reponse,
  });

type Message = Pick<Brouillon, "objet" | "texte">;

// Le message relu par l'artisan part tel quel, sauf la ligne de désinscription : toujours présente, toujours la nôtre.
function avecLien({ objet, texte }: Message, devisId: string): Message {
  const lignes = texte.split("\n").filter((l) => !l.includes(`desinscription?d=${devisId}`));
  return { objet, texte: `${lignes.join("\n").trimEnd()}\n\n${desinscription(devisId)}` };
}

// Envoie les relances dues aujourd'hui, ou seulement celle du devis demandé, avec le message validé s'il y en a un.
export async function envoyerRelances(db: ReturnType<typeof admin>, e: AvecDevis, today: string, seulement?: string, valide?: Message) {
  const bilan = { envoyees: 0, erreurs: 0, raison: "", plafond: false, echecs: [] as Alerte[] };
  const artisan = versArtisan(e);
  const tous = e.devis.map(versDevis);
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
    const brouillon = message ? avecLien(message, devis.id) : relanceModele(devis, action.numero, artisan);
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
      await envoyer(e, devis.client.email, brouillon, devis.id);
      bilan.envoyees++;
    } catch (erreur) {
      console.error(erreur);
      bilan.erreurs++;
      bilan.raison = raisonEchec(erreur);
      bilan.echecs.push({ numero: devis.numero, texte: `Devis ${devis.numero}, ${nomClient(devis)} : ${bilan.raison}` });
      await db.from("relances").delete().eq("id", relance.id);
      await db.from("devis").update({ echec_le: today, echec_raison: bilan.raison }).eq("id", devis.id);
    }
  }
  return bilan;
}

// La première relance d'un devis fictif, envoyée à l'artisan. Le lien porte l'identifiant de l'entreprise : la page de désinscription s'ouvre sans rien arrêter.
export function envoyerTest(e: Entreprise, today: string) {
  const devis: Devis = {
    id: e.id,
    numero: NUMERO_TEST,
    client: { prenom: "Nadia", nom: "Lopez", email: e.email_reponse, ville: "" },
    travaux: "Remplacement d'un chauffe-eau électrique 200 L",
    montant: 1640,
    dateEnvoi: addDays(today, -1),
    statut: "en_attente",
    relances: [],
  };
  return envoyer(e, e.email_reponse, relanceModele(devis, 1, versArtisan(e)), e.id);
}
