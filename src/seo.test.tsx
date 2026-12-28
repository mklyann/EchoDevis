import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { INTROUVABLE, PAGES } from "./pages";
import { ROUTES, ouvrir } from "./routes";
import { PUBLIQUES, ROBOTS, SITEMAP, donnees, metadonnees } from "./seo";
import { GUIDES } from "./lib/guides";
import { A_PARTIR_DE, DEUX_TARIFS } from "./lib/questions";
import { SCRIPT_SESSION } from "./lib/session";

const SITE = "https://echodevis.fr";
const ANCIENNE = /relance-devis-inky|vercel\.app|www\.echodevis/;
const html = Object.fromEntries([...PUBLIQUES, ["404", INTROUVABLE] as const].map(([c, p]) => [c, renderToStaticMarkup(p.page)]));
const chemins = PUBLIQUES.map(([c]) => c);
const liens = (c: string) => [...html[c].matchAll(/<a [^>]*?href="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, "&"));
const doublons = (l: unknown[]) => l.filter((x, i) => l.indexOf(x) !== i);

describe.each(PUBLIQUES)("%s", (chemin, page) => {
  const tete = metadonnees(chemin, page);
  const contenu = (nom: string) => tete.match(new RegExp(`(?:name|property)="${nom}" content="([^"]*)"`))?.[1];

  it("a un titre, une description et une adresse complets", () => {
    expect(page.titre.length).toBeLessThanOrEqual(65);
    expect(page.description!.length).toBeGreaterThanOrEqual(50);
    expect(page.description!.length).toBeLessThanOrEqual(160);
    expect(tete).toContain(`<link rel="canonical" href="${SITE}${chemin}" />`);
    expect(contenu("robots")).toMatch(/^index/);
    expect(contenu("og:url")).toBe(SITE + chemin);
    for (const nom of ["og:title", "og:description", "og:type", "og:image:alt", "twitter:title", "twitter:description", "twitter:card"]) expect(contenu(nom), nom).toBeTruthy();
    for (const nom of ["og:image", "twitter:image"]) expect(contenu(nom)).toBe(`${SITE}/partage.jpg`);
    expect([contenu("og:image:width"), contenu("og:image:height")]).toEqual(["1200", "630"]);
  });

  it("a un seul h1, des titres sans saut de niveau et des images décrites", () => {
    const niveaux = [...html[chemin].matchAll(/<h([1-6])/g)].map((m) => +m[1]);
    expect(niveaux.filter((n) => n === 1)).toHaveLength(1);
    expect(niveaux[0]).toBe(1);
    niveaux.forEach((n, i) => i && expect(n).toBeLessThanOrEqual(niveaux[i - 1] + 1));
    for (const [img] of html[chemin].matchAll(/<img [^>]*>/g)) expect(img).toMatch(/(?=.* alt="[^"]+")(?=.* width="\d+")(?=.* height="\d+")/);
  });

  it("a des données structurées complètes, qui disent ce que la page affiche", () => {
    const texte = html[chemin].replace(/<[^>]+>/g, "").replace(/\u00a0/g, " ").replace(/&#x27;/g, "'").replace(/&quot;/g, '"');
    const graphe = donnees(chemin, page) as Record<string, any>[];
    expect(JSON.parse(tete.match(/ld\+json">(.*?)<\/script>/)![1])["@graph"]).toEqual(JSON.parse(JSON.stringify(graphe)));
    expect(JSON.stringify(graphe)).not.toMatch(/aggregateRating|"review/i);
    const de = (type: string) => graphe.find((n) => n["@type"] === type);
    expect(de("Organization")).toMatchObject({ name: "ÉchoDevis", url: `${SITE}/`, logo: { url: `${SITE}/icone-512.png` } });
    if (chemin === "/") expect(de("WebSite")).toMatchObject({ name: "ÉchoDevis", url: `${SITE}/`, inLanguage: "fr" });
    const logiciel = de("SoftwareApplication");
    if (logiciel) {
      expect(logiciel).toMatchObject({ applicationCategory: "BusinessApplication", operatingSystem: "Web" });
      expect(logiciel.offers.map((o: any) => [o.price, o.priceCurrency])).toEqual([["0", "EUR"], ["19", "EUR"], ["15", "EUR"]]);
    }
    const fil = de("BreadcrumbList");
    expect(!!fil).toBe(chemin.startsWith("/guides"));
    fil?.itemListElement.forEach((e: any, i: number) => {
      expect(e.position).toBe(i + 1);
      expect(chemins).toContain(e.item.replace(SITE, ""));
      expect(texte).toContain(e.name);
    });
    const article = de("Article");
    expect(!!article).toBe(chemin.startsWith("/guides/"));
    if (article) {
      expect(article).toMatchObject({ headline: page.titre, author: { name: "ÉchoDevis" }, mainEntityOfPage: SITE + chemin });
      expect(article.headline.length).toBeLessThanOrEqual(110);
      for (const d of [article.datePublished, article.dateModified]) expect(html[chemin]).toContain(`dateTime="${d}"`);
    }
    for (const q of de("FAQPage")?.mainEntity ?? []) {
      expect(texte).toContain(q.name);
      expect(texte).toContain(q.acceptedAnswer.text);
    }
  });

  it("ne contient aucun lien interne cassé", () => {
    for (const lien of liens(chemin)) {
      expect(lien).not.toMatch(ANCIENNE);
      if (!/^[/#]/.test(lien)) continue;
      const [adresse, ancre] = lien.split("#");
      const cible = adresse.split("?")[0] || chemin;
      expect(PAGES, lien).toHaveProperty([cible]);
      if (ancre) expect(html[cible], lien).toContain(`id="${ancre}"`);
    }
    expect(doublons([...html[chemin].matchAll(/ id="([^"]+)"/g)].map((m) => m[1]))).toEqual([]);
  });
});

it("nomme chaque tarif sur la page des agences, et explique les deux au même endroit", () => {
  const lire = (chemin: string) => html[chemin].replace(/&#x27;/g, "'");
  expect(lire("/tarifs")).toContain(DEUX_TARIFS);
  expect(lire("/tarifs")).toContain(A_PARTIR_DE);
  const agences = lire("/agences");
  expect(agences).toContain(A_PARTIR_DE);
  const [rapport] = agences.match(/<dl class="deux-prix">.*?<\/dl>/s)!;
  expect(rapport.match(/\d+\s€\sHT/g)).toEqual(["15\u00a0€\u00a0HT", "19\u00a0€\u00a0HT"]);
  const reste = agences.replace(/<header.*?<\/header>/s, "").replace(rapport, "").replace(A_PARTIR_DE, "");
  expect(reste).not.toMatch(/19\s€/);
  expect(reste.match(/15\s€[^<.]*/g)).toEqual(Array(2).fill("15 € HT par entreprise cliente et par mois"));
});

it("écrit HT après chaque prix d'ÉchoDevis, avec la mention de TVA", () => {
  for (const chemin of chemins) {
    const texte = `${html[chemin]} ${PAGES[chemin].description}`.replace(/<[^>]+>/g, " ");
    expect(texte.match(/(?<![\d,])(15|19)\s€(?!\sHT)[^.]{0,30}/g), chemin).toBeNull();
  }
  for (const chemin of ["/", "/tarifs", "/agences", "/cgu"]) expect(html[chemin]).toContain("TVA non applicable, article 293 B du CGI.");
});

it("donne le même menu à toutes les pages, dans l'ordre", () => {
  const menus = chemins.filter((c) => c !== "/demo").map((c) => html[c].match(/<nav aria-label="Menu du site">.*?<\/nav>/s)![0]);
  expect(new Set(menus.map((m) => m.replace(/ aria-current="[^"]*"/g, ""))).size).toBe(1);
  expect([...menus[0].matchAll(/<p>(.*?)<\/p>/g)].map((m) => m[1])).toEqual(["Produit", "Ressources", "Compte"]);
  expect([...menus[0].matchAll(/<a [^>]*>(.*?)<\/a>/g)].map((m) => m[1])).toEqual([
    "Fonctionnement", "Tarifs", "Pour les agences", "Guides de relance", "Accord du client et données", "Démo sans compte",
    "Demander un accès par e-mail", "Mon espace, se connecter",
  ]);
});

it("n'emploie nulle part les anciens libellés courts", () => {
  for (const chemin of chemins) {
    const textes = [...html[chemin].matchAll(/<a [^>]*>(.*?)<\/a>/gs)].map((m) => m[1].trim());
    expect(textes.filter((t) => /^(Guides|Agences|Confiance|Se connecter|Voir la démo|Demander un accès)$/.test(t)), chemin).toEqual([]);
  }
});

it("n'utilise jamais deux fois le même titre ni la même description", () => {
  expect(doublons(PUBLIQUES.map(([, p]) => p.titre))).toEqual([]);
  expect(doublons(PUBLIQUES.map(([, p]) => p.description))).toEqual([]);
});

it("mène à chaque page publique en deux clics depuis l'accueil", () => {
  const vus = new Set(["/"]);
  for (let clic = 0; clic < 2; clic++) for (const c of [...vus]) for (const l of liens(c)) if (chemins.includes(l.split(/[?#]/)[0])) vus.add(l.split(/[?#]/)[0]);
  expect(chemins.filter((c) => !vus.has(c))).toEqual([]);
});

it("propose les rubriques et la démo sur la page introuvable", () => {
  expect(liens("404")).toEqual(expect.arrayContaining(["/", "/demo", "/tarifs", "/guides", "/fonctionnement", "/confiance", "/agences"]));
  expect(metadonnees("", INTROUVABLE)).toContain("noindex");
});

it("a un plan du site et un robots.txt limités aux pages publiques", () => {
  expect([...SITEMAP.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1])).toEqual(chemins.map((c) => SITE + c));
  for (const [, date] of SITEMAP.matchAll(/<lastmod>(.*?)<\/lastmod>/g)) expect(date).toMatch(/^2026-\d\d-\d\d$/);
  expect([...SITEMAP.matchAll(/<lastmod>/g)]).toHaveLength(chemins.length);
  expect(SITEMAP).not.toMatch(/\/app|desinscription/);
  expect(ROBOTS).toContain(`Sitemap: ${SITE}/sitemap.xml`);
  for (const r of ["/app$", "/app/", "/app?"]) expect(ROBOTS).toContain(`Disallow: ${r}\n`);
});

it("ouvre dans le navigateur les mêmes pages que celles écrites à la construction", async () => {
  expect(Object.keys(PAGES).filter((c) => !c.startsWith("/guides/")).sort()).toEqual(Object.keys(ROUTES).sort());
  for (const c of [...chemins.filter((c) => c !== "/demo"), "404"]) {
    const { default: Page } = await ouvrir(c === "/" ? c : `${c}/`);
    expect(renderToStaticMarkup(<Page />), c).toBe(html[c]);
  }
});

it("ne répète aucune phrase d'un guide à l'autre", () => {
  const phrases = GUIDES.map((g) => [
    ...new Set([g.resume, g.intro, g.moment, ...g.modeles.flat(), ...g.hesitations.flat(), ...g.eviter, ...g.faq.flat()].flatMap((t) => t.split(/(?<=[.?!])\s+|\n+/)).filter((p) => p.length > 40)),
  ]);
  expect(doublons(phrases.flat())).toEqual([]);
});

it("ne garde aucune ancienne adresse dans le code ni dans les fichiers servis", () => {
  const fichiers = ["index.html", "README.md", ...["src", "api", "public", "docs", "supabase"].flatMap((d) => (readdirSync(d, { recursive: true }) as string[]).map((f) => `${d}/${f}`))];
  const lus = fichiers.filter((f) => /\.(tsx?|css|html|md|sql|webmanifest|txt)$/.test(f) && !f.includes(".test."));
  expect(lus.length).toBeGreaterThan(60);
  expect(lus.filter((f) => ANCIENNE.test(readFileSync(f, "utf8")))).toEqual([]);
  for (const { src } of JSON.parse(readFileSync("public/manifest.webmanifest", "utf8")).icons) expect(existsSync(`public${src}`)).toBe(true);
});

it("autorise le script de session, et lui seul", () => {
  const empreinte = createHash("sha256").update(SCRIPT_SESSION).digest("base64");
  expect(readFileSync("vercel.json", "utf8")).toContain(`script-src 'self' 'sha256-${empreinte}';`);
});
