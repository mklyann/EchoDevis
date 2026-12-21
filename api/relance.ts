import type { Artisan, Devis } from "../src/lib/types.js";
import { redigerAvecClaude } from "./_redaction.js";

type Corps = { devis: Devis; numero: number; artisan: Artisan };

export async function POST(request: Request) {
  try {
    const { devis, numero, artisan }: Corps = await request.json();
    if (![1, 2, 3].includes(numero)) return new Response("Relance inconnue", { status: 400 });
    const brouillon = await redigerAvecClaude(devis, numero, artisan);
    return brouillon ? Response.json(brouillon) : new Response("Rédaction indisponible", { status: 503 });
  } catch {
    // corps illisible, champ manquant ou erreur de l'API : le navigateur bascule sur les modèles locaux
    return new Response("Rédaction impossible", { status: 502 });
  }
}
