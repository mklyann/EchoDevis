import { PDFDocument, degrees } from "pdf-lib";
import { expect, it, vi } from "vitest";
import { tamponner } from "./_tampon.js";

const LIGNES: [string, string, string] = ["Signé par Łukasz Nguyễn le 22 décembre 2026 à 04:40", "Devis D-1", "Empreinte SHA-256 : abc"];

it("ajoute la mention en haut de chaque page, ou sur une page à part si le devis est tourné", async () => {
  const pdf = await PDFDocument.create();
  pdf.addPage([595, 842]);
  pdf.addPage([595, 842]);
  const lu = await PDFDocument.load(await tamponner(await pdf.saveAsBase64(), LIGNES));
  expect(lu.getPages().map((p) => p.getHeight())).toEqual([906, 906]);
  pdf.getPages()[1].setRotation(degrees(90));
  expect((await PDFDocument.load(await tamponner(await pdf.saveAsBase64(), LIGNES))).getPageCount()).toBe(3);
});

it("ne rend jamais un PDF sans mention : un devis qui ne se modifie pas reçoit une page à part", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const lu = await PDFDocument.load(await tamponner(Buffer.from("illisible").toString("base64"), LIGNES));
  expect(lu.getPageCount()).toBe(1);
});
