import { expect, it } from "vitest";
import { Mot, lireDevis } from "./lirePdf.js";

const page = (...textes: [number, number, string][]): Mot[] => textes.map(([x, y, str]) => ({ x, y, str, largeur: str.length * 5, hauteur: 10, page: 1 }));

it("lit un devis en deux colonnes, sans confondre l'artisan et le client", () => {
  const mots = page(
    [50, 800, "Morel Plomberie"], [50, 785, "12 rue des Lilas"], [50, 770, "contact@morel.fr"],
    [350, 800, "DEVIS N° DEV-2026-118"], [350, 785, "Valable jusqu'au 01/12/2026"], [350, 770, "Date : 15/12/2026"],
    [350, 730, "Client :"], [350, 716, "Mme Nadia Lopez"], [350, 702, "8 avenue Foch"], [350, 688, "69006 Lyon"], [350, 674, "nadia.lopez@exemple.fr"],
    [50, 620, "Objet : Remplacement d'un chauffe-eau"],
    [380, 500, "Total HT"], [480, 500, "1 490,91 €"], [380, 485, "TVA 10 %"], [480, 485, "149,09 €"], [380, 470, "Total TTC"], [480, 470, "1 640,00 €"],
  );
  expect(lireDevis(mots, "2026-12-22")).toEqual({
    prenom: "Nadia", nom: "Lopez", email: "nadia.lopez@exemple.fr", ville: "Lyon", travaux: "Remplacement d'un chauffe-eau", montant: "1640", dateEnvoi: "2026-12-15", numero: "DEV-2026-118",
  });
});

it("laisse vide ce qu'il ne trouve pas, dont l'e-mail quand seul celui de l'artisan est écrit", () => {
  const mots = page(
    [50, 800, "Peinture Blanc"], [50, 786, "blanc@exemple.fr"], [320, 760, "Monsieur DURAND Paul"], [320, 732, "38000 Grenoble"],
    [50, 700, "Devis 2026-042"], [50, 686, "Fait le 3 décembre 2026"], [50, 650, "Description"], [50, 636, "Peinture du salon"],
    [350, 600, "Total HT"], [450, 600, "850,50"],
  );
  expect(lireDevis(mots, "2026-12-22")).toEqual({ prenom: "Paul", nom: "DURAND", ville: "Grenoble", travaux: "Peinture du salon", dateEnvoi: "2026-12-03", numero: "2026-042" });
});
