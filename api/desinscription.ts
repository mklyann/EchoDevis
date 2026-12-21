import { timingSafeEqual } from "node:crypto";
import { admin } from "./_supabase.js";
import { signature } from "./_lien.js";

const page = (texte: string, status = 200) =>
  new Response(`<!doctype html><meta charset="utf-8"><title>Désinscription</title><p style="font:18px system-ui;margin:3em auto;max-width:32em">${texte}</p>`, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });

export async function GET(request: Request) {
  const url = new URL(request.url);
  const id = url.searchParams.get("d") ?? "";
  const s = url.searchParams.get("s") ?? "";
  const attendu = signature(id);
  if (!id || s.length !== attendu.length || !timingSafeEqual(Buffer.from(s), Buffer.from(attendu))) {
    return page("Ce lien n'est pas valide.", 400);
  }

  const { error } = await admin().from("devis").update({ desinscrit: true }).eq("id", id);
  if (error) return page("Une erreur est survenue, réessayez plus tard.", 500);
  return page("C'est noté : vous ne recevrez plus de relance au sujet de ce devis.");
}
