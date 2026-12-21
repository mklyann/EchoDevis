import { admin } from "./_supabase.js";
import { redigerAvecClaude } from "./_redaction.js";
import { lienDesinscription } from "./_lien.js";
import { Entreprise, LigneDevis, versDevis } from "../src/lib/db.js";
import { prochaineAction } from "../src/lib/relances.js";
import { DESINSCRIPTION, relanceModele } from "../src/lib/modeles.js";
import { todayIso } from "../src/lib/dates.js";
import { Artisan } from "../src/lib/types.js";

async function envoyer(entreprise: Entreprise, a: string, objet: string, texte: string) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: `${entreprise.nom} <${process.env.RESEND_FROM}>`,
      to: [a],
      reply_to: entreprise.email_reponse,
      subject: objet,
      text: texte,
    }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}`);
}

// Appelée chaque matin par Vercel Cron (voir vercel.json).
export async function GET(request: Request) {
  if (request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response("Non autorisé", { status: 401 });
  }

  const db = admin();
  const today = todayIso();
  const { data, error } = await db
    .from("entreprises")
    .select("*, devis(*, relances(date, objet, texte))")
    .eq("envoi_auto", true)
    .eq("devis.statut", "en_attente")
    .eq("devis.consentement", true)
    .eq("devis.desinscrit", false);
  if (error) return new Response(error.message, { status: 500 });

  const bilan = { envoyees: 0, erreurs: 0 };
  for (const e of data as (Entreprise & { devis: LigneDevis[] })[]) {
    const artisan: Artisan = { entreprise: e.nom, signataire: e.signataire, telephone: e.telephone };

    for (const ligne of e.devis) {
      const devis = versDevis(ligne);
      const action = prochaineAction(devis, today);
      if (action?.type !== "relance") continue;

      // La ligne sert de verrou : la contrainte unique (devis, date) empêche un double envoi le même jour.
      const brouillon = (await redigerAvecClaude(devis, action.numero, artisan).catch(() => null)) ?? relanceModele(devis, action.numero, artisan);
      const texte = `${brouillon.texte.replace(DESINSCRIPTION, "").trimEnd()}\n\nNe plus recevoir de relance pour ce devis : ${lienDesinscription(devis.id)}`;
      const { data: relance, error: verrou } = await db
        .from("relances")
        .insert({ devis_id: devis.id, date: today, objet: brouillon.objet, texte, envoi_auto: true })
        .select("id")
        .single();
      if (verrou) continue;

      try {
        await envoyer(e, devis.client.email, brouillon.objet, texte);
        bilan.envoyees++;
      } catch {
        await db.from("relances").delete().eq("id", relance.id);
        bilan.erreurs++;
      }
    }
  }
  return Response.json(bilan);
}
