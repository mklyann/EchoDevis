import { Artisan, Brouillon, BrouillonOuvert, Devis } from "./types.js";
import { avecLiens, relanceModele } from "./modeles.js";

export const estModifie = ({ objet, texte, modele }: BrouillonOuvert) => objet !== modele.objet || texte !== modele.texte;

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
        return { objet: data.objet, texte: avecLiens(data.texte, devis), source: "claude" };
      }
    }
  } catch {
    // pas de serveur : mode démo
  }
  return relanceModele(devis, numero, artisan);
}
