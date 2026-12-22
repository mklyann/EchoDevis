import { admin } from "./_supabase.js";
import { redigerAvecClaude } from "./_redaction.js";
import { Entreprise, LigneDevis, versDevis } from "../src/lib/db.js";
import { aTraiter } from "../src/lib/relances.js";
import { desinscription, lienDesinscription, relanceModele } from "../src/lib/modeles.js";
import { courrielHtml } from "../src/lib/marque.js";
import { todayIso } from "../src/lib/dates.js";
import { Artisan } from "../src/lib/types.js";

async function envoyer(entreprise: Entreprise, a: string, objet: string, texte: string, lien: string) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: `${entreprise.nom} <${process.env.RESEND_FROM}>`,
      to: [a],
      reply_to: entreprise.email_reponse,
      subject: objet,
      text: texte,
      html: courrielHtml({ nom: entreprise.nom, couleur: entreprise.couleur, logoUrl: entreprise.logo_url }, texte, lien),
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
    .order("date_envoi", { referencedTable: "devis", ascending: false });
  if (error) return new Response(error.message, { status: 500 });

  const bilan = { envoyees: 0, erreurs: 0 };
  for (const e of data as (Entreprise & { devis: LigneDevis[] })[]) {
    const artisan: Artisan = { entreprise: e.nom, signataire: e.signataire, telephone: e.telephone };

    // aTraiter reçoit tous les devis, clos compris : il écarte ceux à ne pas relancer et limite à une relance par client.
    for (const { devis, action } of aTraiter(e.devis.map(versDevis), today)) {
      if (action.type !== "relance") continue;

      // La ligne sert de verrou : la contrainte unique (devis, date) empêche un double envoi le même jour.
      const claude = await redigerAvecClaude(devis, action.numero, artisan).catch(() => null);
      const brouillon = claude ? { ...claude, texte: `${claude.texte}\n\n${desinscription(devis.id)}` } : relanceModele(devis, action.numero, artisan);
      const texte = brouillon.texte;
      const { data: relance, error: verrou } = await db
        .from("relances")
        .insert({ devis_id: devis.id, date: today, objet: brouillon.objet, texte, envoi_auto: true })
        .select("id")
        .single();
      if (verrou) continue;

      try {
        await envoyer(e, devis.client.email, brouillon.objet, texte, lienDesinscription(devis.id));
        bilan.envoyees++;
      } catch {
        await db.from("relances").delete().eq("id", relance.id);
        await db.from("devis").update({ echec_le: today }).eq("id", devis.id);
        bilan.erreurs++;
      }
    }
  }
  return Response.json(bilan);
}
