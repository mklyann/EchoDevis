import { admin, compteConnecte } from "./_supabase.js";
import { paiementOuvert, stripe } from "./_stripe.js";
import { AbonnementStripe, enCours, resumer } from "../src/lib/abonnement.js";
import { SITE } from "../src/lib/site.js";

const echec = (status: number) => Response.json({ erreur: true }, { status });

// L'état vient toujours de Stripe, jamais d'une copie en base : pas de notification à recevoir ni de décalage possible.
async function traiter(request: Request, action?: string) {
  if (!paiementOuvert()) return action ? echec(503) : Response.json({ ouvert: false });
  const db = admin();
  const compte = await compteConnecte(request, db);
  if (!compte) return echec(401);

  const { data: entreprise, error } = await db.from("entreprises").select("id, nom, abonnements(client_stripe)").eq("proprietaire", compte.id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!entreprise) return echec(404);
  let client = (entreprise.abonnements as unknown as { client_stripe: string } | null)?.client_stripe;

  const lire = async () =>
    client ? (await stripe<{ data: AbonnementStripe[] }>("GET", "subscriptions", { customer: client, status: "all", limit: "100" })).data : [];
  const liste = await lire();
  const retour = `${SITE}/app`;

  if (!action) return Response.json(resumer(liste));

  if (action === "payer") {
    if (enCours(liste)) return echec(409);
    if (!client) {
      const cree = await stripe<{ id: string }>("POST", "customers", { name: entreprise.nom, email: compte.email! }, `client-${entreprise.id}`);
      const { error } = await db.from("abonnements").insert({ entreprise_id: entreprise.id, client_stripe: cree.id });
      if (error) throw new Error(error.message);
      client = cree.id;
    }
    const { url } = await stripe<{ url: string }>("POST", "checkout/sessions", {
      mode: "subscription",
      customer: client,
      "line_items[0][price]": process.env.STRIPE_PRICE!,
      "line_items[0][quantity]": "1",
      success_url: retour,
      cancel_url: retour,
      locale: "fr",
    });
    return Response.json({ url });
  }

  if (action === "factures" && client) {
    const { url } = await stripe<{ url: string }>("POST", "billing_portal/sessions", { customer: client, return_url: retour, locale: "fr" });
    return Response.json({ url });
  }

  const abonnement = enCours(liste);
  if ((action === "resilier" || action === "reprendre") && abonnement) {
    await stripe("POST", `subscriptions/${abonnement.id}`, { cancel_at_period_end: String(action === "resilier") });
    return Response.json(resumer(await lire()));
  }
  return echec(400);
}

const proteger = (reponse: Promise<Response>) =>
  reponse.catch((e) => {
    console.error(e);
    return echec(502);
  });

export const GET = (request: Request) => proteger(traiter(request));
export const POST = async (request: Request) => proteger(traiter(request, String((await request.json().catch(() => null))?.action)));
