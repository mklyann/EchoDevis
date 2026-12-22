import type { admin } from "./_supabase.js";
import { envoyerCourriel, raisonEchec } from "./_courriel.js";
import { redigerAvecClaude } from "./_redaction.js";
import { Entreprise, LigneDevis, versDevis } from "../src/lib/db.js";
import { aTraiter } from "../src/lib/relances.js";
import { desinscription, lienDesinscription, relanceModele } from "../src/lib/modeles.js";
import { NUMERO_TEST, courrielHtml } from "../src/lib/marque.js";
import { addDays } from "../src/lib/dates.js";
import { Artisan, Brouillon, Devis } from "../src/lib/types.js";

export type AvecDevis = Entreprise & { devis: LigneDevis[] };
export const AVEC_DEVIS = "*, devis(*, relances(date, objet, texte))";

// Le serveur est à l'heure UTC : entre minuit et 2 h, sa date serait encore celle de la veille.
export const aujourdhui = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });

const versArtisan = (e: Entreprise): Artisan => ({ entreprise: e.nom, signataire: e.signataire, telephone: e.telephone });

const envoyer = (e: Entreprise, a: string, { objet, texte }: Pick<Brouillon, "objet" | "texte">, idLien: string) =>
  envoyerCourriel({
    nom: e.nom,
    a,
    objet,
    texte,
    html: courrielHtml({ nom: e.nom, couleur: e.couleur, logoUrl: e.logo_url }, texte, lienDesinscription(idLien)),
    reponse: e.email_reponse,
  });

// Envoie les relances dues aujourd'hui, ou seulement celle du devis demandé.
export async function envoyerRelances(db: ReturnType<typeof admin>, e: AvecDevis, today: string, seulement?: string) {
  const bilan = { envoyees: 0, erreurs: 0, raison: "" };
  const artisan = versArtisan(e);

  // aTraiter reçoit tous les devis, clos compris : il écarte ceux à ne pas relancer et limite à une relance par client.
  for (const { devis, action } of aTraiter(e.devis.map(versDevis), today)) {
    if (action.type !== "relance" || (seulement && devis.id !== seulement)) continue;

    // La ligne sert de verrou : la contrainte unique (devis, date) empêche un double envoi le même jour.
    const claude = await redigerAvecClaude(devis, action.numero, artisan).catch(() => null);
    const brouillon = claude ? { ...claude, texte: `${claude.texte}\n\n${desinscription(devis.id)}` } : relanceModele(devis, action.numero, artisan);
    const { data: relance, error: verrou } = await db
      .from("relances")
      .insert({ devis_id: devis.id, date: today, objet: brouillon.objet, texte: brouillon.texte, envoi_auto: true })
      .select("id")
      .single();
    if (verrou) continue;

    try {
      await envoyer(e, devis.client.email, brouillon, devis.id);
      bilan.envoyees++;
    } catch (erreur) {
      console.error(erreur);
      bilan.erreurs++;
      bilan.raison = raisonEchec(erreur);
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
