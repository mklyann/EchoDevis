import Anthropic from "@anthropic-ai/sdk";
import type { Artisan, Devis } from "../src/lib/types.js";
import { formatEuros, nomClient, villePropre } from "../src/lib/format.js";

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

// Renvoie null sans clé API ou si le modèle refuse : l'appelant se rabat alors sur les modèles locaux.
export async function redigerAvecClaude(devis: Devis, numero: number, artisan: Artisan) {
  if (!process.env.ANTHROPIC_API_KEY) return null;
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
          `Client : ${nomClient(devis)}, ${villePropre(devis.client.ville)}.`,
          `Devis ${devis.numero} envoyé le ${devis.dateEnvoi} : ${devis.travaux}, ${formatEuros(devis.montant, 2)} TTC.`,
          `Signature : ${artisan.signataire}, ${artisan.entreprise}, ${artisan.telephone}.`,
        ].join("\n"),
      },
    ],
  });
  if (message.stop_reason === "refusal") return null;

  const texte = message.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
  const [premiere, ...reste] = texte.split("\n");
  return { objet: premiere.replace(/^Objet\s*:\s*/i, "").trim(), texte: reste.join("\n").trim() };
}
