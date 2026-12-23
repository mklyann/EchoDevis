import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import Champ from "./components/Champ";
import { genererDemo } from "./lib/demo";

it("dessine autant de cercles que la légende en annonce", () => {
  const html = renderToStaticMarkup(<Champ devis={genererDemo("2026-12-23")} />);
  const [dessin, legende] = html.split("<ul>");
  for (const [, n, nombre] of legende.matchAll(/<i class="n(\d)"[^>]*><\/i>(\d+)/g)) expect(dessin.split(`"n${n}"`).length - 1).toBe(Number(nombre));
  expect(dessin.match(/<i /g)).toHaveLength(72);
});
