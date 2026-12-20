import { Artisan, Brouillon, Devis } from "./types";
import { relanceModele } from "./modeles";

// Demande la relance à la fonction serveur (Claude). Sans clé API ou hors ligne, on garde le modèle local.
export async function redigerRelance(devis: Devis, numero: number, artisan: Artisan): Promise<Brouillon> {
  try {
    const res = await fetch("/api/relance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ devis, numero, artisan }),
    });
    if (res.ok) {
      const data = await res.json();
      if (typeof data.objet === "string" && typeof data.texte === "string") {
        return { objet: data.objet, texte: data.texte, source: "claude" };
      }
    }
  } catch {
    // pas de serveur : mode démo
  }
  return relanceModele(devis, numero, artisan);
}
