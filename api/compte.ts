import { admin } from "./_supabase.js";

// Supprime le compte connecté. La base efface avec lui l'entreprise, ses devis et ses relances.
export async function DELETE(request: Request) {
  const jeton = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (!jeton) return new Response("Non autorisé", { status: 401 });
  const db = admin();
  const { data } = await db.auth.getUser(jeton);
  if (!data.user) return new Response("Non autorisé", { status: 401 });
  const { error } = await db.auth.admin.deleteUser(data.user.id);
  return error ? new Response("Suppression impossible", { status: 500 }) : new Response(null, { status: 204 });
}
