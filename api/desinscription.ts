import { admin } from "./_supabase.js";

const page = (texte: string, status = 200) =>
  new Response(`<!doctype html><meta charset="utf-8"><title>Désinscription</title><p style="font:18px system-ui;margin:3em auto;max-width:32em">${texte}</p>`, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });

export async function GET(request: Request) {
  const url = new URL(request.url);
  const id = url.searchParams.get("d") ?? "";
  // L'identifiant est un UUID aléatoire, connu seulement de l'artisan et du client qui a reçu la relance.
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return page("Ce lien n'est pas valide.", 400);

  const { data, error } = await admin().from("devis").update({ desinscrit: true }).eq("id", id).select("id");
  if (error) return page("Une erreur est survenue, réessayez plus tard.", 500);
  if (!data.length) return page("Ce lien n'est pas valide.", 404);
  return page("C'est noté : vous ne recevrez plus de relance au sujet de ce devis.");
}
