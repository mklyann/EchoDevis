import { Page, PAGES } from "./pages";
import { echapper } from "./lib/marque";
import { SITE } from "./lib/site";

const ORGANISATION = {
  "@type": "Organization",
  "@id": `${SITE}/#organisation`,
  name: "ÉchoDevis",
  url: `${SITE}/`,
  logo: { "@type": "ImageObject", url: `${SITE}/icone-512.png`, width: 512, height: 512 },
  founder: { "@type": "Person", name: "Yann Moukoulou", url: "https://yannmoukoulou.com" },
};

const EDITEUR = { "@id": ORGANISATION["@id"] };

const SITE_WEB = { "@type": "WebSite", "@id": `${SITE}/#site`, name: "ÉchoDevis", url: `${SITE}/`, inLanguage: "fr", publisher: EDITEUR };

const mensuel = (name: string, price: string, unitText: string, seuil?: string) => ({
  "@type": "Offer",
  name,
  price,
  priceCurrency: "EUR",
  priceSpecification: { "@type": "UnitPriceSpecification", ...(seuil ? { minPrice: seuil } : { price }), priceCurrency: "EUR", billingDuration: "P1M", unitText },
});

// Les prix affichés sur la page des tarifs, sans note ni avis : il n'y en a pas.
const LOGICIEL = {
  "@type": "SoftwareApplication",
  "@id": `${SITE}/#logiciel`,
  name: "ÉchoDevis",
  url: `${SITE}/`,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  inLanguage: "fr",
  description: PAGES["/"].description,
  publisher: EDITEUR,
  offers: [
    { "@type": "Offer", name: "Phase de test", price: "0", priceCurrency: "EUR" },
    mensuel("Après la phase de test", "19", "mois et entreprise"),
    mensuel("Pour les agences, après la phase de test", "15", "mois et client", "15"),
  ],
};

export function donnees(chemin: string, { titre, description, faq, fil, publie, modifie }: Page): object[] {
  const graphe: object[] = [ORGANISATION];
  if (chemin === "/") graphe.push(SITE_WEB);
  if (["/", "/tarifs", "/agences"].includes(chemin)) graphe.push(LOGICIEL);
  if (fil)
    graphe.push({
      "@type": "BreadcrumbList",
      itemListElement: [["/", "Accueil"], ...fil].map(([lien, name], i) => ({ "@type": "ListItem", position: i + 1, name, item: SITE + lien })),
    });
  if (publie)
    graphe.push({
      "@type": "Article",
      headline: titre,
      description,
      inLanguage: "fr",
      datePublished: publie,
      dateModified: modifie,
      author: { "@type": "Organization", name: "ÉchoDevis", url: `${SITE}/` },
      publisher: EDITEUR,
      image: `${SITE}/partage.jpg`,
      mainEntityOfPage: SITE + chemin,
    });
  if (faq)
    graphe.push({
      "@type": "FAQPage",
      mainEntity: faq.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } })),
    });
  return graphe;
}

// Ce qui suit le titre dans l'en-tête de chaque page.
export function metadonnees(chemin: string, page: Page) {
  if (page.prive) return `<meta name="robots" content="noindex" />`;
  const t = echapper(page.titre);
  const d = echapper(page.description!);
  // « < » est écrit autrement pour qu'aucun texte ne puisse fermer la balise.
  const graphe = JSON.stringify({ "@context": "https://schema.org", "@graph": donnees(chemin, page) }).replace(/</g, "\\u003c");
  return `<meta name="description" content="${d}" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <link rel="canonical" href="${SITE}${chemin}" />
    <meta property="og:type" content="${page.publie ? "article" : "website"}" />
    <meta property="og:locale" content="fr_FR" />
    <meta property="og:site_name" content="ÉchoDevis" />
    <meta property="og:title" content="${t}" />
    <meta property="og:description" content="${d}" />
    <meta property="og:url" content="${SITE}${chemin}" />
    <meta property="og:image" content="${SITE}/partage.jpg" />
    <meta property="og:image:type" content="image/jpeg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="Logo ÉchoDevis : vos devis obtiennent enfin une réponse" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${t}" />
    <meta name="twitter:description" content="${d}" />
    <meta name="twitter:image" content="${SITE}/partage.jpg" />
    <meta name="twitter:image:alt" content="Logo ÉchoDevis : vos devis obtiennent enfin une réponse" />
    <script type="application/ld+json">${graphe}</script>`;
}

export const PUBLIQUES = Object.entries(PAGES).filter(([, p]) => !p.prive);

export const SITEMAP = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${PUBLIQUES.map(([c, p]) => `  <url><loc>${SITE}${c}</loc><lastmod>${p.modifie}</lastmod></url>`).join("\n")}
</urlset>
`;

// « /app » tout court bloquerait aussi /apple-touch-icon.png.
export const ROBOTS = `User-agent: *
Allow: /
Disallow: /app$
Disallow: /app/
Disallow: /app?

Sitemap: ${SITE}/sitemap.xml
`;
