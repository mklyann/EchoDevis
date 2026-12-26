// Contrôle du site publié : npm run controle, ou npm run controle -- https://une-autre-adresse
const SITE = "https://echodevis.fr";
const base = process.argv[2] ?? SITE;
const ANCIENNE = "relance-devis-inky.vercel.app";
let echecs = 0;

function verifier(nom, ok, detail = "") {
  if (!ok) echecs++;
  console.log(`${ok ? "ok   " : "ÉCHEC"} ${nom}${detail && ` : ${detail}`}`);
}

// L'en-tête évite la redirection de l'ancienne adresse, voir vercel.json.
const lire = (url) => fetch(url, { redirect: "manual", headers: { "x-controle": "1" } });

const robots = await (await lire(`${base}/robots.txt`)).text();
verifier("robots.txt annonce le plan du site", robots.includes(`Sitemap: ${SITE}/sitemap.xml`));
verifier("robots.txt écarte l'espace connecté", ["/app$", "/app/", "/app?"].every((c) => robots.includes(`Disallow: ${c}\n`)));

const plan = await (await lire(`${base}/sitemap.xml`)).text();
const pages = [...plan.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
verifier("sitemap.xml ne contient que des pages publiques", pages.length > 0 && pages.every((p) => p.startsWith(`${SITE}/`) && !/\/(app|api|compte)\b|desinscription/.test(p)), `${pages.length} adresses`);
const etrangeres = ["/guides/regles-relance", "/conditions-utilisation"];
const etats = await Promise.all(etrangeres.map(async (c) => (await lire(base + c)).status));
verifier("/cgu est au plan du site, les adresses qui n'existent pas n'y sont pas", pages.includes(`${SITE}/cgu`) && etrangeres.every((c, i) => !pages.includes(SITE + c) && etats[i] === 404));

const liens = new Set();
const nommees = [];
const yahoo = [];
await Promise.all(
  pages.map(async (page) => {
    const reponse = await lire(page.replace(SITE, base));
    const html = await reponse.text();
    const canonique = html.match(/<link rel="canonical" href="(.*?)"/)?.[1];
    const balise = (nom) => html.match(new RegExp(`(?:name|property)="${nom}" content="([^"]+)"`))?.[1];
    const partage = balise("description") && balise("og:title") && balise("og:description") === balise("description") && balise("og:url") === page && balise("og:image") === `${SITE}/partage.jpg` && balise("twitter:card");
    let types = [];
    try {
      types = JSON.parse(html.match(/ld\+json">(.*?)<\/script>/s)[1])["@graph"].map((n) => n["@type"]);
    } catch {}
    const ok = !!partage && types.includes("Organization") && reponse.status === 200 && canonique === page && html.match(/<h1[\s>]/g)?.length === 1 && !html.includes(ANCIENNE) && !/name="robots" content="noindex/.test(html);
    verifier(`${page.replace(SITE, "")} répond, balises, données structurées et H1 en ordre`, ok, ok ? "" : `${reponse.status} ${canonique}`);
    if (/yann|moukoulou|linkedin\.com|github\.com/i.test(html)) nommees.push(page.replace(SITE, ""));
    if (/yahoo/i.test(html)) yahoo.push(page.replace(SITE, ""));
    for (const [, lien] of html.matchAll(/<a [^>]*href="(\/[^"#]*)/g)) liens.add(lien.replaceAll("&amp;", "&"));
  }),
);

verifier("le nom de l'éditeur n'est que dans les pages légales", nommees.sort().join() === "/cgu,/confidentialite,/mentions-legales", nommees.join(", "));
verifier("aucune adresse yahoo", !yahoo.length, yahoo.join(", "));

const morts = (await Promise.all([...liens].map(async (l) => ((await lire(base + l)).status === 200 ? "" : l)))).filter(Boolean);
verifier("aucun lien interne cassé", liens.size > 0 && !morts.length, morts.join(", ") || `${liens.size} liens`);

const absente = await lire(`${base}/cette-page-n-existe-pas`);
const html404 = await absente.text();
verifier("une page absente répond 404", absente.status === 404, String(absente.status));
verifier("la page 404 mène à l'accueil et à la démo", html404.includes('href="/"') && html404.includes('href="/demo"'));

if (base === SITE)
  for (const depart of ["https://www.echodevis.fr/tarifs", "http://echodevis.fr/tarifs"]) {
    const r = await lire(depart);
    verifier(`${depart} redirige en 308`, r.status === 308 && r.headers.get("location") === `${SITE}/tarifs`, `${r.status} ${r.headers.get("location")}`);
  }

process.exit(echecs ? 1 : 0);
