import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { INTROUVABLE, PAGES } from "./pages";
import { echapper } from "./lib/marque";

// Après vite build : écrit chaque page publique en HTML, avec son titre et ses données structurées, pour qu'elle se lise sans JavaScript.
const SITE = "https://relance-devis-inky.vercel.app";
process.env.APP_URL ??= SITE;
const modele = readFileSync("dist/index.html", "utf8");

const ORGANISATION = {
  "@type": "Organization",
  "@id": `${SITE}/#organisation`,
  name: "ÉchoDevis",
  url: `${SITE}/`,
  logo: `${SITE}/icone.png`,
  founder: { "@type": "Person", name: "Yann Moukoulou", url: "https://yannmoukoulou.com" },
};

const LOGICIEL = {
  "@type": "SoftwareApplication",
  name: "ÉchoDevis",
  url: `${SITE}/`,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  inLanguage: "fr",
  description: PAGES["/"].description,
  publisher: { "@id": `${SITE}/#organisation` },
  offers: [
    { "@type": "Offer", name: "Phase de test", price: "0", priceCurrency: "EUR" },
    {
      "@type": "Offer",
      name: "Après la phase de test",
      price: "19",
      priceCurrency: "EUR",
      priceSpecification: { "@type": "UnitPriceSpecification", price: "19", priceCurrency: "EUR", billingDuration: "P1M", unitText: "mois" },
    },
  ],
};

function donnees(chemin: string) {
  const { faq } = PAGES[chemin];
  const graphe: object[] = chemin === "/" || chemin === "/tarifs" ? [ORGANISATION, LOGICIEL] : [ORGANISATION];
  if (chemin !== "/") {
    const etapes = chemin.split("/").map((_, i, l) => l.slice(0, i + 1).join("/") || "/");
    graphe.push({
      "@type": "BreadcrumbList",
      itemListElement: etapes.map((e, i) => ({ "@type": "ListItem", position: i + 1, name: i ? PAGES[e].titre.replace(", ÉchoDevis", "") : "Accueil", item: SITE + e })),
    });
  }
  if (faq)
    graphe.push({
      "@type": "FAQPage",
      mainEntity: faq.map(([question, reponse]) => ({ "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: reponse } })),
    });
  // « < » est écrit autrement pour qu'aucun texte ne puisse fermer la balise.
  return `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": graphe }).replace(/</g, "\\u003c")}</script>`;
}

function ecrire(fichier: string, chemin: string, { titre, description, page, dynamique, prive }: typeof INTROUVABLE) {
  const t = echapper(titre);
  const d = echapper(description ?? "");
  const tete = prive
    ? `<meta name="robots" content="noindex" />`
    : `<meta name="description" content="${d}" />
    <link rel="canonical" href="${SITE}${chemin}" />
    <meta property="og:type" content="website" />
    <meta property="og:locale" content="fr_FR" />
    <meta property="og:site_name" content="ÉchoDevis" />
    <meta property="og:title" content="${t}" />
    <meta property="og:description" content="${d}" />
    <meta property="og:url" content="${SITE}${chemin}" />
    <meta property="og:image" content="${SITE}/partage.jpg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="Logo ÉchoDevis : vos devis obtiennent enfin une réponse" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${t}" />
    <meta name="twitter:description" content="${d}" />
    <meta name="twitter:image" content="${SITE}/partage.jpg" />
    ${donnees(chemin)}`;
  const html = modele
    .replace(/<title>.*<\/title>/, () => `<title>${t}</title>\n    ${tete}`)
    .replace('<div id="root"></div>', (vide) => (dynamique ? vide : `<div id="root">${renderToStaticMarkup(page)}</div>`));
  mkdirSync(`dist/${fichier}`.replace(/\/[^/]*$/, ""), { recursive: true });
  writeFileSync(`dist/${fichier}`, html);
}

for (const [chemin, page] of Object.entries(PAGES)) ecrire(`${chemin.slice(1)}/index.html`.replace(/^\//, ""), chemin, page);
ecrire("404.html", "", INTROUVABLE);

const publiques = Object.keys(PAGES).filter((c) => !PAGES[c].prive);
writeFileSync(
  "dist/sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${publiques.map((c) => `  <url><loc>${SITE}${c}</loc></url>`).join("\n")}\n</urlset>\n`,
);
// « /app » tout court bloquerait aussi /apple-touch-icon.png.
writeFileSync("dist/robots.txt", `User-agent: *\nAllow: /\nDisallow: /app$\nDisallow: /app/\nDisallow: /app?\n\nSitemap: ${SITE}/sitemap.xml\n`);
