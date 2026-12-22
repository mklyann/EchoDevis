import { admin } from "./_supabase.js";
import { envoyerCourriel } from "./_courriel.js";
import { emailValide, formatAttente } from "../src/lib/connexion.js";
import { CONTACT } from "../src/lib/contact.js";
import { echapper } from "../src/lib/marque.js";

const reponse = (texte: string, status = 200) => Response.json({ texte }, { status });
const champ = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// Demande de pilote depuis la page « Pour les agences ». Rien n'est gardé en base : la demande arrive par e-mail.
export async function POST(request: Request) {
  const corps = (await request.json().catch(() => null)) ?? {};
  const agence = champ(corps.agence, 100).replace(/\s+/g, " ");
  const email = champ(corps.email, 200).toLowerCase();
  if (!agence) return reponse("Indiquez le nom de votre agence.", 400);
  if (!emailValide(email)) return reponse("Cette adresse e-mail n'est pas valable. Vérifiez-la, par exemple nom@agence.fr.", 400);
  const panne = `Votre demande n'a pas pu être transmise. Écrivez-nous à ${CONTACT}.`;
  if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM) return reponse(panne, 503);

  const { data: attente, error } = await admin().rpc("demander_connexion", { p_email: `agence:${email}`, p_ip: request.headers.get("x-real-ip") ?? "" });
  if (error) return reponse(panne, 503);
  if (attente > 0) return reponse(`Trop de demandes. Réessayez dans ${formatAttente(attente)}.`, 429);

  const texte = `Agence : ${agence}\nE-mail : ${email}\nClients artisans : ${champ(corps.clients, 50) || "non précisé"}\n\n${champ(corps.message, 2000)}`;
  try {
    await envoyerCourriel({ nom: "ÉchoDevis", a: CONTACT, objet: `Demande de pilote agence : ${agence}`, texte, html: `<p>${echapper(texte).replace(/\n/g, "<br>")}</p>`, reponse: email });
  } catch (e) {
    console.error(e);
    return reponse(panne, 502);
  }
  return reponse(`Demande envoyée. Nous vous répondrons à ${email} sous 2 jours ouvrés.`);
}
