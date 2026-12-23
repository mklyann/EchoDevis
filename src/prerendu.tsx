import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { INTROUVABLE, PAGES, Page } from "./pages";
import { echapper } from "./lib/marque";
import { ROBOTS, SITEMAP, metadonnees } from "./seo";

// Après vite build : écrit chaque page en HTML, avec son titre et ses données structurées, pour qu'elle se lise sans JavaScript.
const modele = readFileSync("dist/index.html", "utf8");

function ecrire(fichier: string, chemin: string, page: Page) {
  const html = modele
    .replace(/<title>.*<\/title>/, () => `<title>${echapper(page.titre)}</title>\n    ${metadonnees(chemin, page)}`)
    .replace('<div id="root"></div>', () => `<div id="root">${renderToStaticMarkup(page.page)}</div>`);
  mkdirSync(`dist/${fichier}`.replace(/\/[^/]*$/, ""), { recursive: true });
  writeFileSync(`dist/${fichier}`, html);
}

for (const [chemin, page] of Object.entries(PAGES)) ecrire(`${chemin.slice(1)}/index.html`.replace(/^\//, ""), chemin, page);
ecrire("404.html", "", INTROUVABLE);
writeFileSync("dist/sitemap.xml", SITEMAP);
writeFileSync("dist/robots.txt", ROBOTS);
