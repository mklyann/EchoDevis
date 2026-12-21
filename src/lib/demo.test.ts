import { expect, it } from "vitest";
import { genererDemo } from "./demo.js";
import { aTraiter } from "./relances.js";
import { statistiques } from "./stats.js";

const today = "2026-12-20";

it("génère toujours les mêmes données pour une date donnée", () => {
  expect(genererDemo(today)).toEqual(genererDemo(today));
});

it("produit des données cohérentes", () => {
  for (const d of genererDemo(today)) {
    expect(d.dateEnvoi <= today).toBe(true);
    if (d.dateReponse) {
      expect(d.dateReponse >= d.dateEnvoi && d.dateReponse <= today).toBe(true);
      expect(d.relances.every((r) => r.date <= d.dateReponse!)).toBe(true);
    }
  }
});

it("laisse des relances à faire et montre l'effet des relances", () => {
  const list = genererDemo(today);
  expect(aTraiter(list, today).length).toBeGreaterThan(3);
  expect(statistiques(list).partApresRelance).toBeGreaterThan(0.3);
});
