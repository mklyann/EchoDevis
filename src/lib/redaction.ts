import { Artisan, Brouillon, Devis } from "./types.js";
import { desinscription, relanceModele } from "./modeles.js";

// Demande la relance à la fonction serveur (Claude). Sans clé API ou hors ligne, on garde le modèle local.
export async function redigerRelance(devis: Devis, numero: number, artisan: Artisan): Promise<Brouillon> {
  const { prenom, nom, ville } = devis.client;
  try {
    const res = await fetch("/api/relance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // Seules les informations utiles à la rédaction partent vers le serveur : pas d'email ni d'historique.
      body: JSON.stringify({
        numero,
        artisan,
        devis: { ...devis, client: { prenom, nom, ville }, relances: undefined },
      }),
    });
    if (res.ok) {
      const data = await res.json();
      if (typeof data.objet === "string" && typeof data.texte === "string") {
        return { objet: data.objet, texte: `${data.texte}\n\n${desinscription(devis.id)}`, source: "claude" };
      }
    }
  } catch {
    // pas de serveur : mode démo
  }
  return relanceModele(devis, numero, artisan);
}
