import type { admin } from "./_supabase.js";
import { envoyerCourriel } from "./_courriel.js";
import { echapper } from "../src/lib/marque.js";

export type Alerte = { numero: string; texte: string };

// Prévient le titulaire du compte, avec un lien vers chaque devis. Une alerte qui échoue ne bloque rien : l'information est aussi dans le journal.
export async function alerter(db: ReturnType<typeof admin>, e: { id: string; nom: string; proprietaire: string }, objet: string, alertes: Alerte[]) {
  try {
    const { data, error } = await db.auth.admin.getUserById(e.proprietaire);
    if (error || !data.user.email) throw error ?? new Error("Compte sans adresse e-mail");
    const liens = alertes.map((a) => ({ ...a, lien: `${process.env.APP_URL}/app?${new URLSearchParams({ entreprise: e.id, devis: a.numero })}` }));
    await envoyerCourriel({
      nom: "ÉchoDevis",
      a: data.user.email,
      objet: `${e.nom} : ${objet}`,
      texte: liens.map((a) => `${a.texte}\nVoir le devis : ${a.lien}`).join("\n\n"),
      html: `<!doctype html><html lang="fr"><body style="margin:0;padding:24px;color:#0b1b3a;font:16px/1.5 Arial,sans-serif">
<p><strong>${echapper(e.nom)}</strong></p>
${liens.map((a) => `<p>${echapper(a.texte)}<br><a href="${echapper(a.lien)}">Voir le devis</a></p>`).join("\n")}
</body></html>`,
    });
  } catch (erreur) {
    console.error(erreur);
  }
}
