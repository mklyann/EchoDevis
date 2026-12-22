import { admin } from "./_supabase.js";
import { alerter } from "./_alerte.js";
import { AVEC_DEVIS, AvecDevis, aujourdhui, envoyerRelances } from "./_envoi.js";

// Appelée chaque matin par Vercel Cron (voir vercel.json).
export async function GET(request: Request) {
  if (request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response("Non autorisé", { status: 401 });
  }

  const db = admin();
  const { data, error } = await db
    .from("entreprises")
    .select(AVEC_DEVIS)
    .eq("envoi_auto", true)
    .order("date_envoi", { referencedTable: "devis", ascending: false });
  if (error) return new Response(error.message, { status: 500 });

  const total = { envoyees: 0, erreurs: 0 };
  for (const e of data as AvecDevis[]) {
    const { envoyees, erreurs, echecs } = await envoyerRelances(db, e, aujourdhui());
    total.envoyees += envoyees;
    total.erreurs += erreurs;
    if (echecs.length) await alerter(db, e, "echec", echecs.length > 1 ? `${echecs.length} relances n'ont pas pu être envoyées` : "une relance n'a pas pu être envoyée", echecs);
  }
  return Response.json(total);
}
