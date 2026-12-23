import { expect, it } from "vitest";
import { avecLiens, relanceModele, sansLiens } from "./modeles.js";
import { ARTISAN_DEMO } from "./demo.js";
import { Devis } from "./types.js";

const devis: Devis = {
  id: "1",
  numero: "D-2026-0142",
  client: { nom: "Roux", prenom: "Hugo", email: "h@exemple.fr", ville: "Bron" },
  travaux: "Création d'une douche à l'italienne",
  montant: 4200,
  dateEnvoi: "2026-11-02",
  statut: "en_attente",
  relances: [],
};

it("personnalise la relance avec le client, le devis et la signature", () => {
  const b = relanceModele(devis, 1, ARTISAN_DEMO);
  expect(b.objet).toContain("D-2026-0142");
  expect(b.texte).toMatch(/^Bonjour Hugo,/);
  expect(b.texte).toContain("création d'une douche");
  expect(b.texte).toContain("2 novembre");
  expect(b.texte).toContain(ARTISAN_DEMO.signataire);
  expect(b.texte).toMatch(new RegExp(`/api/desinscription\\?d=${devis.id}$`));
});

it("change de message selon le numéro de relance", () => {
  const textes = [1, 2, 3].map((n) => relanceModele(devis, n, ARTISAN_DEMO).texte);
  expect(new Set(textes).size).toBe(3);
  expect(textes[2]).toContain("classerai");
});

it("envoie les devis de la démo vers la page de désinscription de la démo", () => {
  expect(relanceModele({ ...devis, id: "demo-3" }, 1, ARTISAN_DEMO).texte).toMatch(/\/demo\/desinscription\?d=demo-3$/);
});

it("montre un brouillon sans lien, et remet les liens dans le message envoyé", () => {
  const { texte } = relanceModele({ ...devis, signable: true }, 1, ARTISAN_DEMO);
  expect(sansLiens(texte, devis.id)).not.toContain("http");
  expect(avecLiens(sansLiens(texte, devis.id), { ...devis, signable: true })).toBe(texte);
});
