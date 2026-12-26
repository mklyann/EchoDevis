import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { renderToString } from "react-dom/server";
import { expect, it } from "vitest";
import { CONTACT } from "./lib/contact";
import { INTROUVABLE } from "./pages";
import { metadonnees, PUBLIQUES } from "./seo";

// Le produit ne porte aucun nom personnel. Seules les trois pages légales nomment l'éditeur.
const PERSONNEL = /yann|moukoulou|mklyann|yahoo|linkedin\.com|github\.com\/(?!simpals)/gi;

function fichiers(chemin: string): string[] {
  if (statSync(chemin).isDirectory()) return readdirSync(chemin).flatMap((f) => fichiers(join(chemin, f)));
  return /\.(tsx?|css|html|json|webmanifest|txt|md|svg|xml|sql)$/.test(chemin) && !/\.test\.tsx?$/.test(chemin) ? [chemin] : [];
}

const NOMMENT = ["/mentions-legales", "/confidentialite", "/cgu"];

it("n'écrit un nom personnel que dans les pages légales", () => {
  const trouves = ["src", "api", "public", "docs", "supabase", "index.html", "vercel.json", "package.json", "README.md"]
    .flatMap(fichiers)
    .flatMap((f) => (readFileSync(f, "utf8").match(PERSONNEL) ?? []).map((mot) => `${f} : ${mot}`));
  expect([...new Set(trouves)]).toEqual(["src/Legal.tsx : Yann", "src/Legal.tsx : Moukoulou"]);
});

it.each([...PUBLIQUES, ["404", INTROUVABLE] as const])("%s ne montre que le contact du produit", (chemin, page) => {
  const balises = metadonnees(chemin, page);
  const corps = renderToString(page.page!);
  const html = balises + corps;
  expect(balises.match(PERSONNEL)).toBeNull();
  expect([...new Set(corps.match(PERSONNEL))]).toEqual(NOMMENT.includes(chemin) ? ["Yann", "Moukoulou"] : []);
  // La démo n'a pas de pied de page.
  if (chemin !== "/demo") expect(html).toContain(`mailto:${CONTACT}`);
});
