import Anthropic from "@anthropic-ai/sdk";
import type { Artisan, Devis } from "../src/lib/types";

const client = new Anthropic();

const SYSTEME = `Tu rédiges des relances de devis pour un artisan du bâtiment en France.
Le message part par email, au nom de l'artisan, vers un client qui n'a pas répondu à son devis.
Règles :
- vouvoiement, ton direct et chaleureux, phrases courtes, pas de formules toutes faites ni de pression commerciale ;
- 60 à 110 mots hors signature ;
- reprendre le numéro du devis, les travaux concernés et la date d'envoi ;
- relance 1 : simple rappel et proposition d'en parler ;
- relance 2 : lever un frein possible (budget, délai, choix des matériaux) avec une solution concrète ;
- relance 3 : dernier message, annoncer poliment le classement du dossier sans culpabiliser ;
- terminer par la signature fournie, sans rien inventer (pas de remise, pas de date d'intervention).
Réponds uniquement avec la première ligne "Objet : ..." puis une ligne vide puis le corps du message.`;

type Corps = { devis: Devis; numero: number; artisan: Artisan };

export async function POST(request: Request) {
  if (!process.env.ANTHROPIC_API_KEY) return Response.json({ erreur: "Clé API absente" }, { status: 503 });

  let corps: Corps;
  try {
    corps = await request.json();
  } catch {
    return Response.json({ erreur: "Requête illisible" }, { status: 400 });
  }
  const { devis, numero, artisan } = corps;
  if (!devis?.client || !artisan || ![1, 2, 3].includes(numero)) {
    return Response.json({ erreur: "Données incomplètes" }, { status: 400 });
  }

  const contexte = [
    `Relance numéro ${numero} sur 3.`,
    `Client : ${devis.client.prenom} ${devis.client.nom} (${devis.client.professionnel ? "professionnel" : "particulier"}), ${devis.client.ville}.`,
    `Devis ${devis.numero} envoyé le ${devis.dateEnvoi} : ${devis.travaux}, ${devis.montant} euros TTC.`,
    `Relances déjà envoyées : ${devis.relances.length}.`,
    `Signature : ${artisan.signataire}, ${artisan.entreprise}, ${artisan.telephone}.`,
  ].join("\n");

  try {
    const message = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 2000,
      output_config: { effort: "low" },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SYSTEME,
      messages: [{ role: "user", content: contexte }],
    });

    if (message.stop_reason === "refusal") return Response.json({ erreur: "Refus du modèle" }, { status: 502 });

    const texte = message.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
    const [premiere, ...reste] = texte.split("\n");
    const objet = premiere.replace(/^Objet\s*:\s*/i, "").trim();
    return Response.json({ objet, texte: reste.join("\n").trim() });
  } catch (err) {
    const status = err instanceof Anthropic.APIError ? err.status ?? 502 : 502;
    return Response.json({ erreur: "Rédaction impossible" }, { status });
  }
}
