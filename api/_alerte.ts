import type { admin } from "./_supabase.js";
import { envoyerCourriel, raisonEchec } from "./_courriel.js";
import type { Entreprise } from "../src/lib/db.js";
import type { TypeAlerte } from "../src/lib/types.js";
import { echapper, entete } from "../src/lib/marque.js";
import { SITE } from "../src/lib/site.js";

export type Alerte = { devisId: string; numero: string; texte: string };
export type Destinataire = Pick<Entreprise, "id" | "nom" | "logo_url" | "proprietaire" | `alerte_${TypeAlerte}`>;

// Écrit au titulaire du compte, au nom de son entreprise. Sans numéro de devis, le lien ouvre l'espace.
export async function envoyerAlerte(db: ReturnType<typeof admin>, e: Destinataire, objet: string, alertes: { numero?: string; texte: string }[]) {
  const { data, error } = await db.auth.admin.getUserById(e.proprietaire);
  if (error || !data.user.email) throw error ?? new Error("Compte sans adresse e-mail");
  const liens = alertes.map((a) => ({
    texte: a.texte,
    action: a.numero ? "Voir le devis" : "Ouvrir mon espace",
    lien: `${SITE}/app?${new URLSearchParams({ entreprise: e.id, ...(a.numero && { devis: a.numero }) })}`,
  }));
  await envoyerCourriel({
    nom: e.nom,
    a: data.user.email,
    objet: `Alerte : ${objet}`,
    texte: liens.map((a) => `${a.texte}\n${a.action} : ${a.lien}`).join("\n\n"),
    html: `<!doctype html><html lang="fr"><body style="margin:0;padding:24px;color:#0b1b3a;font:16px/1.5 Arial,sans-serif">
${entete({ nom: e.nom, couleur: "", logoUrl: e.logo_url })}
${liens.map((a) => `<p>${echapper(a.texte)}<br><a href="${echapper(a.lien)}">${a.action}</a></p>`).join("\n")}
<p style="font-size:14px;color:#55607a">Vous choisissez vos alertes dans les réglages de votre espace.</p>
</body></html>`,
  });
  return data.user.email;
}

// Alerte liée à un événement, si l'artisan ne l'a pas coupée. Elle est notée dans le journal, partie ou non, et un échec ne bloque rien.
export async function alerter(db: ReturnType<typeof admin>, e: Destinataire, type: TypeAlerte, objet: string, alertes: Alerte[]) {
  if (e[`alerte_${type}`] === false) return;
  let echec: string | null = null;
  try {
    await envoyerAlerte(db, e, objet, alertes);
  } catch (erreur) {
    console.error(erreur);
    echec = raisonEchec(erreur);
  }
  const { error } = await db.from("alertes").insert(alertes.map((a) => ({ devis_id: a.devisId, type, echec })));
  if (error) console.error(error);
}
