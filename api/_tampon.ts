import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

const BANDE = 40;

// WinAnsi, la police de base des PDF, ne connaît que le latin courant : « Łukasz » devient « Lukasz ».
const latin = (s: string) =>
  s.replace(/[\u202f\u2009]/g, " ").replace(/[łŁ]/g, (c) => (c === "ł" ? "l" : "L")).normalize("NFC")
    .replace(/[^\x20-\x7e\xa0-\xff]/g, (c) => c.normalize("NFD").replace(/[^\x20-\x7e]/g, "") || "?");

// Écrit la mention sous chaque page, dans une bande ajoutée en bas : rien du devis n'est recouvert. Le PDF d'origine, lui, ne change pas.
export async function tamponner(base64: string, lignes: [string, string]) {
  const pdf = await PDFDocument.load(base64);
  const police = await pdf.embedFont(StandardFonts.Helvetica);
  const pages = pdf.getPages();
  // Le bas d'une page tournée n'est pas celui qu'on voit : la mention va alors sur une page à part.
  const cibles = pages.some((p) => p.getRotation().angle % 360) ? [pdf.addPage([595, 842])] : pages;
  for (const page of cibles) {
    const { x, y, width, height } = page.getCropBox();
    page.setMediaBox(x, y - BANDE, width, height + BANDE);
    page.setCropBox(x, y - BANDE, width, height + BANDE);
    page.drawRectangle({ x, y: y - BANDE, width, height: BANDE, color: rgb(0.95, 0.95, 0.95) });
    lignes.map(latin).forEach((texte, i) => {
      const taille = Math.min([10, 7][i], (width - 40) / police.widthOfTextAtSize(texte, 1));
      page.drawText(texte, { x: x + 20, y: y - 17 - i * 14, size: taille, font: police, color: rgb(0.1, 0.1, 0.1) });
    });
  }
  return pdf.save();
}
