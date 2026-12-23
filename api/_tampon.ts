import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

const BANDE = 64;

// WinAnsi, la police de base des PDF, ne connaît que le latin courant : « Łukasz » devient « Lukasz ».
const latin = (s: string) =>
  s.replace(/[\u202f\u2009]/g, " ").replace(/[łŁ]/g, (c) => (c === "ł" ? "l" : "L")).normalize("NFC")
    .replace(/[^\x20-\x7e\xa0-\xff]/g, (c) => c.normalize("NFD").replace(/[^\x20-\x7e]/g, "") || "?");

const PROTEGE = "Le devis d'origine est protégé contre la modification. Il s'ouvre depuis la page de signature, avec le lien « PDF d'origine ».";

// Écrit la mention en haut de chaque page, dans une bande ajoutée : elle se lit dès l'ouverture et rien du devis n'est recouvert. Le PDF d'origine, lui, ne change pas.
export async function tamponner(base64: string, mention: [string, string, string]) {
  const lu = await PDFDocument.load(base64).catch((erreur) => (console.error(erreur), null));
  const pdf = lu ?? (await PDFDocument.create());
  const lignes = lu ? mention : [...mention, PROTEGE];
  const [police, grasse] = [await pdf.embedFont(StandardFonts.Helvetica), await pdf.embedFont(StandardFonts.HelveticaBold)];
  const pages = pdf.getPages();
  // Le haut d'une page tournée n'est pas celui qu'on voit : la mention va alors sur une page à part, en tête.
  const cibles = !lu || pages.some((p) => p.getRotation().angle % 360) ? [pdf.insertPage(0, [595, 842])] : pages;
  for (const page of cibles) {
    const { x, y, width, height } = page.getCropBox();
    const haut = y + height + BANDE;
    page.setMediaBox(x, y, width, height + BANDE);
    page.setCropBox(x, y, width, height + BANDE);
    page.drawRectangle({ x, y: y + height, width, height: BANDE, color: rgb(0.92, 0.95, 0.92) });
    lignes.map(latin).forEach((texte, i) => {
      const font = i ? police : grasse;
      const size = Math.min([13, 10, 8, 10][i], (width - 40) / font.widthOfTextAtSize(texte, 1));
      page.drawText(texte, { x: x + 20, y: haut - [21, 37, 52, 90][i], size, font, color: rgb(0.1, 0.1, 0.1) });
    });
  }
  return pdf.save();
}
