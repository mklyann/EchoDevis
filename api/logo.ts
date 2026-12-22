import { admin } from "./_supabase.js";

// Le logo d'une entreprise, tel que l'affichent ses e-mails et ses pages. Public par nature : ses clients le voient.
export async function GET(request: Request) {
  const id = new URL(request.url, "http://localhost").searchParams.get("e") ?? "";
  const absent = new Response(null, { status: 404 });
  if (!/^[0-9a-f-]{36}$/i.test(id)) return absent;
  const { data, error } = await admin().from("logos").select("contenu").eq("entreprise_id", id).maybeSingle();
  if (error) console.error(error);
  if (!data) return absent;
  // L'adresse change à chaque nouveau logo : celui-ci peut rester en cache.
  return new Response(Buffer.from(data.contenu, "base64"), {
    headers: { "Content-Type": "image/png", "X-Content-Type-Options": "nosniff", "Cache-Control": "public, max-age=86400" },
  });
}
