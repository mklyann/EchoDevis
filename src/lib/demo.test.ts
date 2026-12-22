import { expect, it } from "vitest";
import { genererDemo } from "./demo.js";
import { aTraiter, echeances } from "./relances.js";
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

it("montre 8 relances à faire, un devis sans accord et une relance décalée", () => {
  const list = genererDemo(today);
  expect(aTraiter(list, today).length).toBe(8);
  expect(list.filter((d) => d.consentement === false).length).toBe(1);
  expect(echeances(list, today).filter((e) => e.decalee).length).toBe(1);
});

it("laisse des relances à faire et montre l'effet des relances", () => {
  const list = genererDemo(today);
  expect(aTraiter(list, today).length).toBeGreaterThan(3);
  expect(statistiques(list).partApresRelance).toBeGreaterThan(0.3);
});
