import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { INTROUVABLE, PAGES, Page } from "./pages";
import { echapper } from "./lib/marque";
import { SCRIPT_SESSION } from "./lib/session";
import { ROBOTS, SITEMAP, metadonnees } from "./seo";

// Après vite build : écrit chaque page en HTML, avec son titre et ses données structurées, pour qu'elle se lise sans JavaScript.
const modele = readFileSync("dist/index.html", "utf8");

// Sans cela, le navigateur ne découvre le code de la page qu'après avoir lu le code commun.
const manifeste: Record<string, { file: string; isEntry?: boolean; imports?: string[] }> = JSON.parse(readFileSync("dist/.vite/manifest.json", "utf8"));
rmSync("dist/.vite", { recursive: true });

function fichiers(source: string, vus = new Set<string>()) {
  const { file, isEntry, imports = [] } = manifeste[source];
  if (isEntry || vus.has(file)) return vus;
  vus.add(file);
  for (const i of imports) fichiers(i, vus);
  return vus;
}

function ecrire(fichier: string, chemin: string, page: Page) {
  const html = modele
    .replace(/<title>.*<\/title>/, () => `<title>${echapper(page.titre)}</title>\n    ${metadonnees(chemin, page)}`)
    .replace("  </head>", () => [...fichiers(`src/${page.source}.tsx`)].map((f) => `    <link rel="modulepreload" crossorigin href="/${f}" />\n`).join("") + "  </head>")
    .replace('<div id="root"></div>', () => `<div id="root">${renderToStaticMarkup(page.page)}</div>\n    <script>${SCRIPT_SESSION}</script>`);
  mkdirSync(`dist/${fichier}`.replace(/\/[^/]*$/, ""), { recursive: true });
  writeFileSync(`dist/${fichier}`, html);
}

for (const [chemin, page] of Object.entries(PAGES)) ecrire(`${chemin.slice(1)}/index.html`.replace(/^\//, ""), chemin, page);
ecrire("404.html", "", INTROUVABLE);
writeFileSync("dist/sitemap.xml", SITEMAP);
writeFileSync("dist/robots.txt", ROBOTS);
