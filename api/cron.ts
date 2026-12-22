import { admin } from "./_supabase.js";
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
    const { envoyees, erreurs } = await envoyerRelances(db, e, aujourdhui());
    total.envoyees += envoyees;
    total.erreurs += erreurs;
  }
  return Response.json(total);
}
