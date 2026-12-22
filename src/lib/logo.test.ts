import { expect, it } from "vitest";
import { SANS_COUPE, marges } from "./logo.js";

// 10 x 4 pixels, un rectangle de dessin de (3, 1) à (6, 2).
const image = (fond: number[], dessin: number[]) =>
  new Uint8ClampedArray(Array.from({ length: 40 }, (_, i) => (i % 10 >= 3 && i % 10 <= 6 && i >= 10 && i < 30 ? dessin : fond)).flat());

it("trouve les marges vides, sans effacer un logo blanc sur fond transparent", () => {
  const attendu = { gauche: 0.3, droite: 0.3, haut: 0.25, bas: 0.25 };
  expect(marges(image([255, 255, 255, 255], [20, 40, 90, 255]), 10, 4)).toEqual(attendu);
  expect(marges(image([0, 0, 0, 0], [255, 255, 255, 255]), 10, 4)).toEqual(attendu);
  expect(marges(image([255, 255, 255, 255], [255, 255, 255, 255]), 10, 4)).toEqual(SANS_COUPE);
});
