import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { INTROUVABLE } from "./pages";
import { PUBLIQUES } from "./seo";

const rendu = (page: Parameters<typeof renderToString>[0]) => renderToString(page).replace(/&#x27;/g, "'").replace(/&amp;/g, "&");
const NOMS = /ÉchoDevis|LinkedIn|GitHub|HubSpot|WhatsApp|JavaScript|PostgreSQL|[\w.]+@[\w.]+/g;

function colles(html: string) {
  const trouves: string[] = [];
  const chercher = (texte: string, motif: RegExp) => trouves.push(...[...texte.matchAll(motif)].map((m) => m[0]));
  // Un mot qui touche le début ou la fin d'un élément en ligne.
  chercher(html.replace(/<!-- -->/g, ""), /[\p{L}\d]+<\/?(?:span|strong|small|em|b|a)\b[^>]*>[\p{L}\d]+/gu);
  // Un bouton est en flex : une espace ordinaire au bord d'un élément n'y est pas dessinée, il faut une insécable.
  for (const [, , contenu] of html.matchAll(/<(a|button|summary)\b[^>]*class="[^"]*\b(?:btn|onglet)\b[^"]*"[^>]*>(.*?)<\/\1>/gs))
    chercher(contenu, /[^<>]* <(?!!)[^>]*>|<\/?\w[^>]*> [^<>]+/g);
  // Un nombre inséré dans une phrase : le navigateur garde des morceaux séparés, que certains lecteurs recollent sans espace.
  chercher(html, /[\p{L}\d,:]+ <!-- -->[\p{L}\d]+|[\p{L}\d]+<!-- --> [\p{L}\d]+/gu);
  // Deux mots collés dans un même texte.
  for (const texte of html.replace(/<style.*?<\/style>|<!-- -->/gs, "").split(/<[^>]*>/)) chercher(texte.replace(NOMS, ""), /\S*(?:[a-zà-ÿ][A-ZÀ-Ý]|\d[a-zà-ÿ]{3}|[a-zà-ÿ]{2}\d|[,;!?]\p{L}|[a-zà-ÿ]\.[A-ZÀ-Ý])\S*/gu);
  return trouves;
}

it("reconnaît les mots collés", () => {
  expect(colles('<button class="btn">Nouveau<span> devis</span></button>')).toHaveLength(1);
  expect(colles("<p>Nouveau<b>devis</b></p>")).toHaveLength(1);
  expect(colles("<p>s'arrête à <!-- -->20<!-- --> relances</p>")).not.toEqual([]);
  expect(colles("<p>20relances, s'arrête.Puis</p>")).toHaveLength(2);
  expect(colles('<button class="btn">Nouveau<span>\u00a0devis</span></button><p>À <a>lire</a>, 20 relances</p>')).toEqual([]);
});

it.each([...PUBLIQUES, ["404", INTROUVABLE] as const])("%s sépare tous ses mots", (_, page) => {
  expect(colles(rendu(page.page!))).toEqual([]);
});

it.each(["relances", "devis", "journal", "tableau", "apercu"])("la démo sépare tous ses mots, vue %s", async (vue) => {
  vi.resetModules();
  vi.stubGlobal("location", { search: `?vue=${vue}` });
  vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => {}, removeItem: () => {} });
  const { default: Demo } = await import("./Demo");
  expect(colles(rendu(<Demo />))).toEqual([]);
});
