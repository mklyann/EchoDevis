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

it("trouve un client sans étiquette ni civilité, à droite sous l'en-tête", () => {
  const mots = page(
    [50, 800, "Dupont Toiture"], [50, 786, "4 rue Pasteur"], [50, 772, "33000 Bordeaux"], [50, 758, "06 12 34 56 78"],
    [320, 720, "Karim Benali"], [320, 706, "18 rue du Port"], [320, 692, "33300 Bordeaux"],
    [50, 650, "Devis n° D-2026-0042"], [50, 636, "En date du 10/12/2026"], [50, 622, "Valable jusqu'au 10/01/2027"],
    [50, 580, "Désignation"], [50, 560, "Réfection de la toiture"],
    [350, 400, "Total net HT"], [480, 400, "7 600,00 €"], [350, 386, "TVA 10,00 %"], [480, 386, "760,00 €"], [350, 372, "NET À PAYER"], [480, 372, "8 360.00 €"],
  );
  expect(lireDevis(mots, "2026-12-22")).toEqual({ prenom: "Karim", nom: "Benali", ville: "Bordeaux", travaux: "Réfection de la toiture", montant: "8360", dateEnvoi: "2026-12-10", numero: "D-2026-0042" });
});

it("distingue l'adresse de facturation de celle du chantier", () => {
  const mots = page(
    [50, 800, "DEVIS N° DEV00118"], [50, 786, "Date : 12/12/2026"], [350, 800, "Morel Plomberie"],
    [50, 740, "Adresse de facturation"], [50, 726, "Mme LOPEZ Nadia"], [50, 712, "8 avenue Foch"], [50, 698, "69006 Lyon"], [50, 684, "nadia@exemple.fr"],
    [350, 740, "Adresse du chantier"], [350, 726, "2 chemin Vert"], [350, 712, "69340 Francheville"],
    [50, 640, "Description"], [50, 620, "Salle de bains"], [380, 500, "Total TTC"], [480, 500, "9 240,00 €"],
  );
  expect(lireDevis(mots, "2026-12-22")).toEqual({ prenom: "Nadia", nom: "LOPEZ", email: "nadia@exemple.fr", ville: "Lyon", travaux: "Salle de bains", montant: "9240", dateEnvoi: "2026-12-12", numero: "DEV00118" });
});
