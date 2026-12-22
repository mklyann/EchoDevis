import { admin } from "./_supabase.js";
import { alerter } from "./_alerte.js";
import type { Entreprise } from "../src/lib/db.js";
import { nomClient } from "../src/lib/format.js";
import { estEssai, signatureOuverte } from "../src/lib/signature.js";
import { EtapeArret, Marque, pageArret } from "../src/lib/marque.js";

const ANONYME: Marque = { nom: "", couleur: "" };
const page = (etape: EtapeArret, marque = ANONYME, status = 200) =>
  new Response(pageArret(marque, etape), { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
const message = (texte: string, status: number) => page({ etape: "message", texte }, ANONYME, status);

const invalide = (status: number) =>
  message("Ce lien n'est pas valide. Si vous recevez encore des relances, répondez directement au message de l'artisan.", status);
const panne = () => message("Une erreur est survenue, rien n'a été modifié. Réessayez plus tard.", 500);

type Ligne = {
  numero: string;
  client_email: string;
  entreprise_id: string;
  desinscrit: boolean;
  desinscrit_tout: boolean;
  client_prenom: string;
  client_nom: string;
  entreprises: Entreprise;
};

async function traiter(request: Request, portee?: "devis" | "tout") {
  const id = new URL(request.url, "http://localhost").searchParams.get("d") ?? "";
  // L'identifiant est un UUID aléatoire, connu seulement de l'artisan et du client qui a reçu la relance.
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return invalide(400);

  const db = admin();
  const { data, error } = await db
    .from("devis")
    .select("numero, client_prenom, client_nom, client_email, entreprise_id, desinscrit, desinscrit_tout, entreprises(*)")
    .eq("id", id)
    .maybeSingle();
  if (error) return panne();
  if (!data) return invalide(404);
  const devis = data as unknown as Ligne;
  const marque: Marque = { nom: devis.entreprises.nom, couleur: devis.entreprises.couleur, logoUrl: devis.entreprises.logo_url };
  if (!portee) return page({ etape: "confirmer", numero: devis.numero, dejaArrete: devis.desinscrit }, marque);

  // L'essai porte l'adresse de l'artisan lui-même : « tout arrêter » ne doit pas bloquer ses essais suivants.
  const essai = estEssai(devis) && signatureOuverte(devis.client_email, devis.entreprises.email_reponse);
  const { error: echec } =
    portee === "tout" && !essai
      ? await db
          .from("devis")
          .update({ desinscrit: true, desinscrit_tout: true })
          .eq("entreprise_id", devis.entreprise_id)
          // ilike sans joker : même adresse, sans tenir compte des majuscules.
          .ilike("client_email", devis.client_email.replace(/[\\%_]/g, "\\$&"))
      : await db.from("devis").update({ desinscrit: true }).eq("id", id);
  if (echec) return panne();
  // Une seule alerte, même si le client confirme plusieurs fois.
  if (portee === "tout" && !essai ? !devis.desinscrit_tout : !devis.desinscrit) {
    const client = nomClient({ client: { prenom: devis.client_prenom, nom: devis.client_nom, email: "", ville: "" } });
    const texte = `${client} ne veut plus de relance ${portee === "tout" ? "de votre entreprise" : `pour le devis ${devis.numero}`}. Les relances sont arrêtées, vous n'avez rien à faire.`;
    await alerter(db, devis.entreprises, "desinscription", "un client s'est désinscrit", [{ devisId: id, numero: devis.numero, texte: essai ? `[Essai] ${texte}` : texte }]);
  }
  return page({ etape: portee, numero: devis.numero }, marque);
}

// Ouvrir le lien ne change rien : les antivirus de messagerie le font à la place du client.
export const GET = (request: Request) => traiter(request);

export async function POST(request: Request) {
  const portee = new URLSearchParams(await request.text()).get("portee");
  return portee === "devis" || portee === "tout" ? traiter(request, portee) : invalide(400);
}
