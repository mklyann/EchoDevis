import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { INTROUVABLE } from "./pages";
import { PUBLIQUES } from "./seo";

// La flèche dorée des cartes n'est pas un mot.
const rendu = (page: Parameters<typeof renderToString>[0]) => renderToString(page).replace(/<span class="fleche".*?<\/span>/g, "").replace(/&#x27;/g, "'").replace(/&amp;/g, "&");
const NOMS = /ÉchoDevis|HubSpot|WhatsApp|JavaScript|PostgreSQL|[\w.]+@[\w.]+/g;

function colles(html: string) {
  const trouves: string[] = [];
  const chercher = (texte: string, motif: RegExp) => trouves.push(...[...texte.matchAll(motif)].map((m) => m[0]));
  // Deux mots que seules des balises séparent dans une même ligne ou une même case : nom et ville, jour et titre, nombre et unité.
  chercher(html.replace(/<!-- -->/g, ""), /[\p{L}\d]+(?:<\/?(?:span|strong|small|em|b|a|div|i|svg|path)\b[^>]*>)+[\p{L}\d€%]+/gu);
  // Un bouton, un onglet ou un titre s'écrit en un seul texte : coupé, certains lecteurs le recollent (« Tableaude bord »).
  for (const [, balise, attributs, contenu] of html.matchAll(/<(a|button|summary|h1|h2|h3)\b([^>]*)>(.*?)<\/\1>/gs))
    if (balise !== "a" || /\bbtn\b/.test(attributs)) {
      const textes = contenu.split(/<br\/?>|<[^>]*>/).filter((t) => t.trim());
      if (textes.length > 1 && !/<br/.test(contenu)) trouves.push(textes.join("|"));
    }
  // Un nombre inséré dans une phrase : le navigateur garde des morceaux séparés, que certains lecteurs recollent sans espace.
  chercher(html, /[\p{L}\d,:]+ <!-- -->[\p{L}\d]+|[\p{L}\d]+<!-- --> [\p{L}\d]+/gu);
  // Deux mots collés dans un même texte.
  for (const texte of html.replace(/<style.*?<\/style>|<!-- -->/gs, "").split(/<[^>]*>/)) chercher(texte.replace(NOMS, ""), /\S*(?:[a-zà-ÿ][A-ZÀ-Ý]|\d[a-zà-ÿ]{3}|[a-zà-ÿ]{2}\d|[,;!?]\p{L}|[a-zà-ÿ]\.[A-ZÀ-Ý])\S*/gu);
  return trouves;
}

it("reconnaît les mots collés", () => {
  expect(colles('<button class="btn">Tableau<span>\u00a0de bord</span></button>')).toHaveLength(1);
  expect(colles("<li><strong>Laura Lambert</strong><span>Oullins</span></li>")).toHaveLength(1);
  expect(colles("<p>19<b>€</b></p>")).toHaveLength(1);
  expect(colles("<p>Nouveau<b>devis</b></p>")).toHaveLength(1);
  expect(colles("<p>s'arrête à <!-- -->20<!-- --> relances</p>")).not.toEqual([]);
  expect(colles("<p>20relances, s'arrête.Puis</p>")).toHaveLength(2);
  expect(colles('<button class="btn"><span><span>Nouveau devis</span></span></button><p>À <a>lire</a>, 20 relances</p>')).toEqual([]);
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
