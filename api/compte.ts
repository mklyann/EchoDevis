import { admin, compteConnecte } from "./_supabase.js";
import { paiementOuvert, stripe } from "./_stripe.js";

// Supprime le compte connecté. La base efface avec lui l'entreprise, ses devis et ses relances.
export async function DELETE(request: Request) {
  const db = admin();
  const compte = await compteConnecte(request, db);
  if (!compte) return new Response("Non autorisé", { status: 401 });

  // L'abonnement s'arrête d'abord : un compte effacé ne doit plus jamais être débité.
  if (paiementOuvert()) {
    const { data, error } = await db.from("entreprises").select("abonnements(client_stripe)").eq("proprietaire", compte.id).maybeSingle();
    const client = (data?.abonnements as unknown as { client_stripe: string } | null)?.client_stripe;
    const arrete = !error && (!client || (await stripe("DELETE", `customers/${client}`).then(() => true, () => false)));
    if (!arrete) return new Response("Suppression impossible", { status: 502 });
  }

  const { error } = await db.auth.admin.deleteUser(compte.id);
  return error ? new Response("Suppression impossible", { status: 500 }) : new Response(null, { status: 204 });
}
