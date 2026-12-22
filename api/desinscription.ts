import { admin } from "./_supabase.js";
import { alerter } from "./_alerte.js";
import { EtapeArret, Marque, NUMERO_TEST, pageArret } from "../src/lib/marque.js";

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
  entreprises: { proprietaire: string; nom: string; couleur: string; logo_url: string | null };
};

async function traiter(request: Request, portee?: "devis" | "tout") {
  const id = new URL(request.url, "http://localhost").searchParams.get("d") ?? "";
  // L'identifiant est un UUID aléatoire, connu seulement de l'artisan et du client qui a reçu la relance.
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return invalide(400);

  const db = admin();
  const { data, error } = await db
    .from("devis")
    .select("numero, client_prenom, client_nom, client_email, entreprise_id, desinscrit, desinscrit_tout, entreprises(proprietaire, nom, couleur, logo_url)")
    .eq("id", id)
    .maybeSingle();
  if (error) return panne();
  if (!data) {
    // Lien d'un e-mail de test : la vraie page, sans rien à arrêter.
    const { data: e } = await db.from("entreprises").select("nom, couleur, logo_url").eq("id", id).maybeSingle();
    return e ? page({ etape: portee ?? "confirmer", numero: NUMERO_TEST }, { nom: e.nom, couleur: e.couleur, logoUrl: e.logo_url }) : invalide(404);
  }
  const devis = data as unknown as Ligne;
  const marque: Marque = { nom: devis.entreprises.nom, couleur: devis.entreprises.couleur, logoUrl: devis.entreprises.logo_url };
  if (!portee) return page({ etape: "confirmer", numero: devis.numero, dejaArrete: devis.desinscrit }, marque);

  const { error: echec } =
    portee === "tout"
      ? await db
          .from("devis")
          .update({ desinscrit: true, desinscrit_tout: true })
          .eq("entreprise_id", devis.entreprise_id)
          // ilike sans joker : même adresse, sans tenir compte des majuscules.
          .ilike("client_email", devis.client_email.replace(/[\\%_]/g, "\\$&"))
      : await db.from("devis").update({ desinscrit: true }).eq("id", id);
  if (echec) return panne();
  // Une seule alerte, même si le client confirme plusieurs fois.
  if (portee === "tout" ? !devis.desinscrit_tout : !devis.desinscrit) {
    const client = `${devis.client_prenom} ${devis.client_nom}`.trim();
    const texte = `${client} ne veut plus de relance ${portee === "tout" ? "de votre entreprise" : `pour le devis ${devis.numero}`}. Les relances sont arrêtées, vous n'avez rien à faire.`;
    await alerter(db, { id: devis.entreprise_id, ...devis.entreprises }, "un client s'est désinscrit", [{ numero: devis.numero, texte }]);
  }
  return page({ etape: portee, numero: devis.numero }, marque);
}

// Ouvrir le lien ne change rien : les antivirus de messagerie le font à la place du client.
export const GET = (request: Request) => traiter(request);

export async function POST(request: Request) {
  const portee = new URLSearchParams(await request.text()).get("portee");
  return portee === "devis" || portee === "tout" ? traiter(request, portee) : invalide(400);
}
