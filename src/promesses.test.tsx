import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { PAGES } from "./pages";

// Des familles de promesses que le produit ne peut pas tenir, quelle que soit la tournure.
const NEGATION = /\b(aucun|aucune|pas|ne peut|ni)\b/i;
const INTERDITS: [string, (phrase: string) => boolean][] = [
  ["délivrance garantie", (p) => /garanti|assur(e|ons|ent) (la|une|que)|100 ?%/i.test(p) && /envoi|e-mail|délivr|réception|arriv|boîte/i.test(p) && !NEGATION.test(p)],
  ["délivrance sans faille", (p) => /(arrive\w*|délivré\w*|reçu\w*) (toujours|à coup sûr|à tous les coups|proprement)|toujours (reçu|délivré)/i.test(p)],
  ["envoi illimité", (p) => /illimité|sans (aucune )?limite|autant (de relances|d'e-mails|d'envois)/i.test(p) && !NEGATION.test(p.replace(/sans aucune/gi, ""))],
  ["marque blanche totale", (p) => /marque blanche/i.test(p) && !NEGATION.test(p)],
  ["le client ne voit que l'artisan", (p) => /ne (voi|verr)\S* que .{0,30}(marque|nom|logo|couleur|entreprise|artisan)/i.test(p)],
  ["ÉchoDevis invisible", (p) => /n'(y )?appara\S+ (pas|nulle part|jamais)|(reste|est|devient) (totalement |entièrement )?invisible|sans (aucune )?(trace|mention) d'ÉchoDevis|aucune (trace|mention) d'ÉchoDevis|ne (voi|verr|sau)\S* (pas|jamais) ÉchoDevis/i.test(p)],
];
const trouver = (texte: string) =>
  texte.replace(/’/g, "'").split(/(?<=[.!?])\s+|\n/).flatMap((p) => INTERDITS.filter(([, f]) => f(p)).map(([famille]) => `${famille} : ${p.trim()}`));

it.each(Object.entries(PAGES).filter(([, p]) => !p.prive))("%s ne promet rien que le produit ne tienne", (_, { titre, description, faq, page, dynamique }) => {
  const corps = dynamique ? "" : renderToStaticMarkup(page).replace(/<\/?(p|li|h\d|d[tdl]|div|section|t[dhr]|label)\b[^>]*>/g, "\n").replace(/<[^>]+>/g, "").replace(/&#x27;/g, "'").replace(/&quot;/g, '"');
  expect(trouver([titre, description, ...(faq ?? []).flat(), corps].join("\n"))).toEqual([]);
});

it("reconnaît les promesses déjà retirées et leurs variantes, sans bloquer les phrases honnêtes", () => {
  for (const p of [
    "C'est ce qui garantit des envois signés et délivrés proprement pendant le pilote.",
    "Vos clients ne voient que son nom, son logo et ses couleurs.",
    "ÉchoDevis n'apparaît nulle part dans ce qu'ils reçoivent.",
    "ÉchoDevis n'y apparaît pas.",
    "Vos e-mails arrivent toujours en boîte de réception.",
    "Envoyez autant de relances que vous voulez.",
    "Une marque blanche complète.",
    "Leurs clients ne verront jamais ÉchoDevis.",
  ])
    expect(trouver(p), p).not.toEqual([]);
  expect(trouver("Aucun outil ne peut garantir l'arrivée d'un e-mail. Chaque entreprise ne voit que ses propres devis.")).toEqual([]);
});
