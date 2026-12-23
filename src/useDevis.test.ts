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

it("n'annonce des changements gardés que si le visiteur en a fait", () => {
  const demo = genererDemo(todayIso());
  garder(demo);
  expect(charger()).toBeNull();

  garder(demo.map((d, i) => (i ? d : { ...d, statut: "accepte" as const })));
  expect(charger()?.[0].statut).toBe("accepte");

  garder(demo);
  expect(charger()).toBeNull();
});
