import { admin } from "./_supabase.js";
import { pageDesinscription } from "./_page.js";

const INVALIDE = "Ce lien n'est pas valide. Si vous recevez encore des relances, répondez directement au message de l'artisan.";

const page = (message: string, status = 200, entreprise?: string) =>
  new Response(pageDesinscription(message, entreprise), { status, headers: { "Content-Type": "text/html; charset=utf-8" } });

export async function GET(request: Request) {
  const url = new URL(request.url);
  const id = url.searchParams.get("d") ?? "";
  // L'identifiant est un UUID aléatoire, connu seulement de l'artisan et du client qui a reçu la relance.
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return page(INVALIDE, 400);

  const { data, error } = await admin().from("devis").update({ desinscrit: true }).eq("id", id).select("numero, entreprises(nom)");
  if (error) return page("Une erreur est survenue, réessayez plus tard.", 500);
  if (!data.length) return page(INVALIDE, 404);
  const { numero, entreprises } = data[0] as unknown as { numero: string; entreprises: { nom: string } };
  return page(`C'est noté : vous ne recevrez plus de relance au sujet du devis ${numero}.`, 200, entreprises.nom);
}
