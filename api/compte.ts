import { admin, compteConnecte } from "./_supabase.js";
import { paiementOuvert, stripe } from "./_stripe.js";

// Supprime le compte connecté. La base efface avec lui l'entreprise, ses devis et ses relances.
export async function DELETE(request: Request) {
  const db = admin();
  const compte = await compteConnecte(request, db);
  if (!compte) return new Response("Non autorisé", { status: 401 });

  // L'abonnement s'arrête d'abord : un compte effacé ne doit plus jamais être débité.
  if (paiementOuvert()) {
    const { data, error } = await db.from("entreprises").select("abonnements(client_stripe)").eq("proprietaire", compte.id);
    if (error) return new Response("Suppression impossible", { status: 502 });
    for (const e of data) {
      const client = (e.abonnements as unknown as { client_stripe: string } | null)?.client_stripe;
      if (client && !(await stripe("DELETE", `customers/${client}`).then(() => true, () => false))) return new Response("Suppression impossible", { status: 502 });
    }
  }

  const { error } = await db.auth.admin.deleteUser(compte.id);
  return error ? new Response("Suppression impossible", { status: 500 }) : new Response(null, { status: 204 });
}
