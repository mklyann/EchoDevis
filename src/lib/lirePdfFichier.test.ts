import { PDFDocument, StandardFonts } from "pdf-lib";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { expect, it } from "vitest";
import { PHOTO, lireDevis, motsDuPdf, verifierPdf } from "./lirePdf.js";

// Vrais fichiers PDF, clients fictifs. Les deux mises en page sont reconstituées : ce ne sont pas des exports d'Obat ni de Tolteck.
type Texte = [x: number, y: number, texte: string, taille?: number];
async function fichier(...pages: Texte[][]) {
  const pdf = await PDFDocument.create();
  const police = await pdf.embedFont(StandardFonts.Helvetica);
  for (const textes of pages) {
    const page = pdf.addPage([595, 842]);
    for (const [x, y, texte, size = 10] of textes) page.drawText(texte, { x, y, size, font: police });
  }
  return new File([new Uint8Array(await pdf.save())], "devis.pdf", { type: "application/pdf" });
}
const lire = async (f: File) => motsDuPdf(await getDocument({ data: await verifierPdf(f), useSystemFonts: true }).promise);

it("lit un PDF façon Obat : client à droite sans étiquette, lots numérotés, net à payer sur la seconde page", async () => {
  const f = await fichier(
    [
      [40, 800, "MARTIN RÉNOVATION SARL", 14], [40, 784, "12 rue des Lilas"], [40, 770, "69003 Lyon"], [40, 756, "contact@martin-renovation.example"], [40, 742, "SIRET 000 000 000 00000"],
      [330, 720, "Mme Claire Fontaine", 11], [330, 705, "5 rue Garibaldi"], [330, 690, "69006 Lyon"], [330, 675, "claire.fontaine@exemple.fr"],
      [40, 640, "Devis n° D-2026-0317", 14], [40, 622, "En date du 14/12/2026"], [40, 608, "Valable jusqu'au 14/01/2027"],
      [40, 575, "N°"], [75, 575, "Désignation"], [330, 575, "Qté"], [370, 575, "Unité"], [420, 575, "PU HT"], [470, 575, "TVA"], [510, 575, "Total HT"],
      [40, 555, "1"], [75, 555, "Rénovation d'une salle de bains"], [510, 555, "7 200,00 €"],
      [40, 540, "1.1"], [75, 540, "Dépose de la baignoire"], [330, 540, "1,00"], [370, 540, "U"], [420, 540, "450,00 €"], [470, 540, "10 %"], [510, 540, "450,00 €"],
      [40, 525, "1.2"], [75, 525, "Pose d'un receveur 120 x 90"], [330, 525, "1,00"], [370, 525, "U"], [420, 525, "6 750,00 €"], [470, 525, "10 %"], [510, 525, "6 750,00 €"],
    ],
    [[380, 780, "Total net HT"], [500, 780, "7 200,00 €"], [380, 765, "TVA 10,00 %"], [500, 765, "720,00 €"], [380, 748, "NET À PAYER", 12], [495, 748, "7 920,00 €", 12], [40, 700, "Acompte de 30 % à la commande : 2 376,00 €"]],
  );
  expect(lireDevis(await lire(f), "2026-12-22")).toEqual({
    prenom: "Claire", nom: "Fontaine", email: "claire.fontaine@exemple.fr", ville: "Lyon", travaux: "Rénovation d'une salle de bains", montant: "7920", dateEnvoi: "2026-12-14", numero: "D-2026-0317",
  });
});

it("lit un PDF façon Tolteck : adresse de facturation à côté du chantier, total TTC", async () => {
  const f = await fichier([
    [40, 800, "Durand Toiture", 13], [40, 785, "durand@artisan.example"], [360, 800, "DEVIS N° DEV00204", 14], [360, 782, "Date : 11/12/2026"],
    [40, 730, "Adresse de facturation"], [40, 715, "M. PETIT Hugo"], [40, 700, "3 allée des Pins"], [40, 685, "38000 Grenoble"], [40, 670, "hugo.petit@exemple.fr"],
    [330, 730, "Adresse du chantier"], [330, 715, "18 route du Lac"], [330, 700, "38410 Uriage"],
    [40, 630, "Description"], [340, 630, "Quantité"], [410, 630, "Prix unitaire"], [500, 630, "Montant HT"],
    [40, 610, "Réfection de la toiture"], [340, 610, "85 m²"], [410, 610, "96,00 €"], [500, 610, "8 160,00 €"],
    [400, 560, "Total HT"], [500, 560, "8 160,00 €"], [400, 545, "TVA 10 %"], [500, 545, "816,00 €"], [400, 530, "Total TTC"], [500, 530, "8 976,00 €"],
  ]);
  expect(lireDevis(await lire(f), "2026-12-22")).toEqual({
    prenom: "Hugo", nom: "PETIT", email: "hugo.petit@exemple.fr", ville: "Grenoble", travaux: "Réfection de la toiture", montant: "8976", dateEnvoi: "2026-12-11", numero: "DEV00204",
  });
});

it("refuse un scan, une photo renommée et un fichier trop lourd, avec la marche à suivre", async () => {
  // Un scan est une page sans aucun texte.
  const scan = await PDFDocument.create();
  scan.addPage().drawRectangle({ x: 50, y: 50, width: 300, height: 500 });
  await expect(lire(new File([new Uint8Array(await scan.save())], "scan.pdf"))).rejects.toThrow(PHOTO);
  await expect(verifierPdf(new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0])], "photo.pdf"))).rejects.toThrow("Ce fichier n'est pas un PDF.");
  await expect(verifierPdf(new File([new Uint8Array(3 * 1024 * 1024 + 1)], "gros.pdf"))).rejects.toThrow("3 Mo");
});
