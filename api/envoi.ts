import { admin, compteConnecte } from "./_supabase.js";
import { raisonEchec } from "./_courriel.js";
import { AVEC_DEVIS, AvecDevis, aujourdhui, envoyerRelances, envoyerTest } from "./_envoi.js";
import { formatAttente } from "../src/lib/connexion.js";

const reponse = (texte: string, status = 200) => Response.json({ texte }, { status });

// Envoi demandé par l'artisan : la relance due d'un devis, ou un e-mail de test vers sa propre adresse.
export async function POST(request: Request) {
  const { devis } = (await request.json().catch(() => null)) ?? {};
  const db = admin();
  const compte = await compteConnecte(request, db);
  if (!compte) return reponse("Votre session a expiré. Reconnectez-vous, puis réessayez.", 401);
  if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM) return reponse("L'envoi d'e-mails n'est pas encore configuré.", 503);

  const { data, error } = await db.from("entreprises").select(AVEC_DEVIS).eq("proprietaire", compte.id).maybeSingle();
  if (error || !data) return reponse("L'envoi n'a pas abouti, rien n'est parti. Réessayez.", 500);
  const e = data as AvecDevis;

  if (devis) {
    if (!e.envoi_auto) return reponse("Activez d'abord l'envoi automatique dans les réglages.", 403);
    const { envoyees, raison } = await envoyerRelances(db, e, aujourdhui(), String(devis));
    if (envoyees) return reponse("relance envoyée");
    return raison
      ? reponse(`La relance n'est pas partie. ${raison}`, 502)
      : reponse("Rien n'est parti : cette relance n'est pas due aujourd'hui, ou le client en a déjà reçu une.", 409);
  }

  // L'adresse de réponse est libre : la même limite que la connexion empêche d'inonder quelqu'un d'e-mails de test.
  const { data: attente, error: panne } = await db.rpc("demander_connexion", { p_email: `test:${compte.id}`, p_ip: request.headers.get("x-real-ip") ?? "" });
  if (panne) return reponse("L'envoi n'a pas abouti, rien n'est parti. Réessayez.", 500);
  if (attente > 0) return reponse(`Trop d'e-mails de test. Réessayez dans ${formatAttente(attente)}.`, 429);
  try {
    await envoyerTest(e, aujourdhui());
  } catch (erreur) {
    console.error(erreur);
    return reponse(`L'e-mail de test n'est pas parti. ${raisonEchec(erreur)}`, 502);
  }
  return reponse(`E-mail de test envoyé à ${e.email_reponse}. Vérifiez aussi vos courriers indésirables.`);
}
