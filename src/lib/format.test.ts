import { expect, it } from "vitest";
import { nomClient, nomPropre, prenomPropre, villePropre } from "./format.js";

it("remet les noms en forme sans toucher à ceux qui le sont déjà", () => {
  expect(["yann", "YANN", " jean-pierre ", "JeanPierre", "élodie", "Léa"].map(prenomPropre)).toEqual(["Yann", "Yann", "Jean-Pierre", "Jean Pierre", "Élodie", "Léa"]);
  expect(["d'arc", "McDonald", "DUPONT", "le goff", "SCI Les Pins", "Yann moukoulou", "Mairie de Saint-ouen"].map(nomPropre)).toEqual(["D'Arc", "McDonald", "Dupont", "Le Goff", "SCI Les Pins", "Yann Moukoulou", "Mairie de Saint-Ouen"]);
  expect(nomClient({ client: { prenom: "yann", nom: "moukoulou", email: "", ville: "" } })).toBe("Yann Moukoulou");
});

it("écrit la ville comme sur une carte", () => {
  expect(["lyon", "LE HAVRE", "aix-en-provence", "Neuilly sur seine", "val-d'isère", "Saint-Étienne", ""].map(villePropre)).toEqual(["Lyon", "Le Havre", "Aix-en-Provence", "Neuilly sur Seine", "Val-d'Isère", "Saint-Étienne", ""]);
});
