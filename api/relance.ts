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
  if (!process.env.ANTHROPIC_API_KEY) return new Response("Clé API absente", { status: 503 });

  try {
    const { devis, numero, artisan }: Corps = await request.json();
    if (![1, 2, 3].includes(numero)) return new Response("Relance inconnue", { status: 400 });

    const message = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 2000,
      output_config: { effort: "low" },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SYSTEME,
      messages: [
        {
          role: "user",
          content: [
            `Relance numéro ${numero} sur 3.`,
            `Client : ${devis.client.prenom} ${devis.client.nom}, ${devis.client.ville}.`,
            `Devis ${devis.numero} envoyé le ${devis.dateEnvoi} : ${devis.travaux}, ${devis.montant} euros TTC.`,
            `Signature : ${artisan.signataire}, ${artisan.entreprise}, ${artisan.telephone}.`,
          ].join("\n"),
        },
      ],
    });
    if (message.stop_reason === "refusal") return new Response("Refus du modèle", { status: 502 });

    const texte = message.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
    const [premiere, ...reste] = texte.split("\n");
    return Response.json({ objet: premiere.replace(/^Objet\s*:\s*/i, "").trim(), texte: reste.join("\n").trim() });
  } catch {
    // corps illisible, champ manquant ou erreur de l'API : le navigateur bascule sur les modèles locaux
    return new Response("Rédaction impossible", { status: 502 });
  }
}
