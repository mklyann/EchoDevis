import { expect, it } from "vitest";
import { correspond } from "./recherche";
import { genererDemo } from "./demo";

const devis = { ...genererDemo("2026-12-23")[0], numero: "D-2026-0172", client: { prenom: "Léa", nom: "Girard", email: "", ville: "" }, travaux: "Remplacement d'un chauffe-eau électrique 200 L" };

it.each(["Remplacement chauffe-eau électrique", "electrique CHAUFFE EAU", "lea girard", "girard chauffe", "D-2026-0172", "0172", "d’un chauffe-eau", "  ", ""])("trouve « %s »", (r) => {
  expect(correspond(devis, r)).toBe(true);
});

it.each(["chauffe-eau gaz", "D-2026-0171", "Laura"])("ne trouve pas « %s »", (r) => {
  expect(correspond(devis, r)).toBe(false);
});
