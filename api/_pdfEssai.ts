import { Devis } from "../src/lib/types.js";
import { formatDate } from "../src/lib/dates.js";

// Une page de texte écrite à la main : assez pour l'essai, sans ajouter de bibliothèque PDF au serveur.
export function pdfEssai(devis: Devis, entreprise: string) {
  const lignes: [taille: number, y: number, texte: string][] = [
    [22, 780, "DEVIS D'ESSAI, sans valeur"],
    [12, 740, entreprise],
    [12, 710, `Devis n° ${devis.numero}`],
    [12, 692, `Date : ${formatDate(devis.dateEnvoi)}`],
    [12, 660, "Client : Mme Nadia Lopez (personne fictive)"],
    [12, 620, `Objet : ${devis.travaux}`],
    [12, 580, "Total HT : 1 490,91 €"],
    [12, 562, "TVA 10 % : 149,09 €"],
    [14, 538, "Total TTC : 1 640,00 €"],
    [10, 490, "Ce document sert à essayer la signature en ligne. Il n'engage personne."],
  ];
  // WinAnsi : le latin courant, et l'euro au code 80. Le reste devient « ? ».
  const latin = (s: string) =>
    s.replace(/\u202f/g, " ").replace(/œ/g, "oe").replace(/’/g, "'").replace(/[^\x20-\x7e\xa0-\xff€]/g, "?").replace(/€/g, "\x80").replace(/[\\()]/g, "\\$&");
  const contenu = lignes.map(([taille, y, texte]) => `BT /F1 ${taille} Tf 60 ${y} Td (${latin(texte)}) Tj ET`).join("\n");
  const objets = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    `<< /Length ${contenu.length} >>\nstream\n${contenu}\nendstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const positions = objets.map((o, i) => {
    const debut = pdf.length;
    pdf += `${i + 1} 0 obj\n${o}\nendobj\n`;
    return `${String(debut).padStart(10, "0")} 00000 n \n`;
  });
  const table = pdf.length;
  pdf += `xref\n0 ${objets.length + 1}\n0000000000 65535 f \n${positions.join("")}trailer\n<< /Size ${objets.length + 1} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF`;
  return Buffer.from(pdf, "latin1").toString("base64");
}
