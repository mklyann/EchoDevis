import { admin, compteConnecte } from "./_supabase.js";
import { envoyerAlerte } from "./_alerte.js";
import { raisonEchec } from "./_courriel.js";
import { AVEC_DEVIS, AvecDevis, aujourdhui, envoyerEssai, envoyerRelances } from "./_envoi.js";
import { PLAFOND_JOUR } from "../src/lib/relances.js";

const reponse = (texte: string, status = 200) => Response.json({ texte }, { status });

// Le message relu par l'artisan. L'objet tient sur une ligne : un retour à la ligne y ajouterait des en-têtes.
function lireMessage(objet: unknown, texte: unknown) {
  if (typeof objet !== "string" || typeof texte !== "string") return null;
  const message = { objet: objet.replace(/\s+/g, " ").trim(), texte: texte.trim() };
  return message.objet && message.texte && message.objet.length <= 200 && message.texte.length <= 5000 ? message : null;
}

// Envoi demandé par l'artisan : la relance due d'un devis, avec le message qu'il vient de valider, ou un essai vers sa propre adresse.
export async function POST(request: Request) {
  const { entreprise, devis, objet, texte, alerte } = (await request.json().catch(() => null)) ?? {};
  const db = admin();
  const compte = await compteConnecte(request, db);
  if (!compte) return reponse("Votre session a expiré. Reconnectez-vous, puis réessayez.", 401);
  if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM) return reponse("L'envoi d'e-mails n'est pas encore configuré.", 503);

  const { data, error } = await db.from("entreprises").select(AVEC_DEVIS).eq("proprietaire", compte.id).eq("id", String(entreprise)).maybeSingle();
  if (error || !data) return reponse("L'envoi n'a pas abouti : votre client n'a rien reçu. Réessayez.", 500);
  const e = data as AvecDevis;

  if (devis) {
    const valide = objet === undefined && texte === undefined ? undefined : lireMessage(objet, texte);
    if (valide === null) return reponse("Message non envoyé : il faut un objet (200 caractères au plus) et un texte (5 000 au plus).", 400);
    if (!valide && !e.envoi_auto) return reponse("Cette relance attend votre accord : relisez-la, puis validez-la.", 403);
    const { envoyees, raison, plafond } = await envoyerRelances(db, e, aujourdhui(), String(devis), valide);
    if (plafond) return reponse(`Les ${PLAFOND_JOUR} envois du jour sont faits. Cette relance est reportée à demain.`, 429);
    if (envoyees) return reponse("relance envoyée");
    return raison
      ? reponse(`La relance n'a pas pu être envoyée. ${raison}`, 502)
      : reponse("Aucun envoi : cette relance n'est pas due aujourd'hui, ou le client en a déjà reçu une.", 409);
  }

  // L'adresse de réponse est libre : la même limite que la connexion empêche d'inonder quelqu'un d'e-mails de test.
  const { data: attente, error: panne } = await db.rpc("demander_connexion", { p_email: `test:${compte.id}`, p_ip: request.headers.get("x-real-ip") ?? "" });
  if (panne) return reponse("L'envoi n'a pas abouti : votre client n'a rien reçu. Réessayez.", 500);
  if (attente > 0) return Response.json({ texte: "Trop d'essais à la suite.", attente }, { status: 429 });
  try {
    if (alerte) {
      let echec: string | null = null;
      const adresse = await envoyerAlerte(db, e, "test", [{ texte: "Ceci est une alerte de test. Vos alertes arrivent bien à cette adresse." }]).catch((erreur) => {
        echec = raisonEchec(erreur);
        throw erreur;
      }).finally(async () => {
        const { error } = await db.from("alertes").insert({ entreprise_id: e.id, type: "test", echec });
        if (error) console.error(error);
      });
      return reponse(`Alerte de test envoyée à ${adresse}. Vérifiez aussi vos courriers indésirables.`);
    }
    await envoyerEssai(db, e, aujourdhui());
  } catch (erreur) {
    console.error(erreur);
    return reponse(`L'essai n'a pas pu être envoyé. ${raisonEchec(erreur)}`, 502);
  }
  return reponse(`Essai envoyé à ${e.email_reponse}. Ouvrez-le pour signer le devis ou vous désinscrire, puis regardez le journal. Vérifiez aussi vos courriers indésirables.`);
}
