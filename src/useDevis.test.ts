import { beforeEach, expect, it, vi } from "vitest";
import { charger, garder } from "./useDevis";
import { genererDemo } from "./lib/demo";
import { todayIso } from "./lib/dates";

beforeEach(() => {
  const stock = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => stock.get(k) ?? null,
    setItem: (k: string, v: string) => stock.set(k, v),
    removeItem: (k: string) => stock.delete(k),
  });
});

const demo = genererDemo(todayIso());
const modele = { objet: "Votre devis", texte: "Bonjour Laura," };
const message = { ...modele, modele, source: "modele" as const, ferme: false };

it("n'annonce des changements gardés que si le visiteur en a fait", () => {
  garder(demo, {});
  expect(charger()).toBeNull();

  garder(demo.map((d, i) => (i ? d : { ...d, statut: "accepte" as const })), {});
  expect(charger()?.devis[0].statut).toBe("accepte");

  garder(demo, {});
  expect(charger()).toBeNull();
});

it("garde un message modifié, pas un message seulement ouvert", () => {
  garder(demo, { "demo-1/1": message, "demo-2/1": null });
  expect(charger()).toBeNull();

  garder(demo, { "demo-1/1": { ...message, texte: "Bonjour Madame," }, "demo-2/1": message });
  expect(Object.keys(charger()!.brouillons)).toEqual(["demo-1/1"]);
  expect(charger()!.brouillons["demo-1/1"]!.texte).toBe("Bonjour Madame,");
});
