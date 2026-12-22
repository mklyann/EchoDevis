import { expect, it } from "vitest";
import { MODELE_CSV, analyserCsv, decoder, lireDate, lireMontant, numeroSuivant } from "./importCsv.js";
import { aTraiter } from "./relances.js";

const today = "2026-12-22";
const TITRES = "Nom du client;E-mail;Travaux;Montant;Date d'envoi;Accord de relance";

const DIX_LIGNES = `${TITRES}
Lopez;nadia@exemple.fr;Chauffe-eau;1 640,50 €;10/12/2026;oui
Petit;marc@exemple.fr;Fuite;320;11/12/2026;non
Roux;hugo(at)exemple.fr;Douche;4200;11/12/2026;oui
Blanc;julie@exemple.fr;"Radiateurs ; salon";2.400,00;12/12/2026;OUI
Garnier;ines@exemple.fr;Adoucisseur;;12/12/2026;oui
Lopez;NADIA@exemple.fr;Chauffe-eau;1640,50;2026-12-10;oui
Faure;leo@exemple.fr;Chaudière;5100;13/12/2026;
Henry;lea@exemple.fr;Entretien;280;14/12/2026;oui
Diallo;fatou@exemple.fr;Fuite;450;15/12/2026;non
Perrin;tom@exemple.fr;Vasque;900;16/12/2026;oui`;

it("importe 7 lignes sur 10, rejette 2 avec raison et signale 1 doublon", () => {
  const lignes = analyserCsv(DIX_LIGNES, [], today);
  const devis = lignes.flatMap((l) => l.devis ?? []);
  expect(devis).toHaveLength(7);
  expect(lignes.filter((l) => !l.devis && !l.doublon).map((l) => [l.ligne, l.raisons])).toEqual([
    [4, ["e-mail invalide"]],
    [6, ["montant manquant"]],
  ]);
  expect(lignes.filter((l) => l.doublon).map((l) => l.ligne)).toEqual([7]);
  expect(devis[2].travaux).toBe("Radiateurs ; salon");
  expect(new Set(devis.map((d) => d.numero)).size).toBe(7);

  expect(lignes.filter((l) => l.devis && !l.devis.consentement).map((l) => l.raisons[0].split(" :")[0])).toEqual(["Pas d'accord", "Accord absent", "Pas d'accord"]);

  const file = aTraiter(devis, today).map((x) => x.devis.client.nom);
  expect(file).toEqual(["Lopez", "Blanc", "Henry", "Perrin"]);
  expect(analyserCsv(DIX_LIGNES, devis, today).filter((l) => l.devis)).toEqual([]);
  // Un devis supprimé peut être réimporté, sous un nouveau numéro.
  expect(analyserCsv(DIX_LIGNES, [{ ...devis[0], supprimeLe: today }], today)[0].devis?.numero).toBe("D-2026-0102");
});

it("accepte son propre modèle et refuse un fichier sans les bonnes colonnes", () => {
  expect(analyserCsv(MODELE_CSV, [], today).map((l) => l.devis?.client.prenom)).toEqual(["Nadia", "Marc"]);
  expect(() => analyserCsv("Nom;Ville\nLopez;Lyon", [], today)).toThrow(/e-mail, travaux, montant/);
  expect(() => analyserCsv(TITRES, [], today)).toThrow(/aucun devis/);
});

it("lit les montants, les dates et les accents d'Excel", () => {
  expect(["1640", "1 640,5", "1.640,50", "1,640.50", "12.500", "0", "abc", "-5"].map(lireMontant)).toEqual([1640, 1640.5, 1640.5, 1640.5, 12500, null, null, null]);
  expect(["1/2/26", "31/12/2026", "2026-02-28", "31/02/2026", "demain"].map(lireDate)).toEqual(["2026-02-01", "2026-12-31", "2026-02-28", null, null]);
  expect(decoder(new Uint8Array([0x50, 0x72, 0xe9]).buffer)).toBe("Pré");
});

it("ne réutilise pas un numéro après une suppression", () => {
  expect(numeroSuivant(["D-2026-0101", "D-2026-0103"], today)).toBe("D-2026-0104");
  expect(numeroSuivant([], today)).toBe("D-2026-0101");
});
