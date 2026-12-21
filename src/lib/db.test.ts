import { expect, it } from "vitest";
import { LigneDevis, versDevis, versLigne } from "./db.js";

const ligne: LigneDevis = {
  id: "1",
  numero: "D-1",
  client_prenom: "Anne",
  client_nom: "Petit",
  client_email: "a@exemple.fr",
  client_ville: "Lyon",
  travaux: "Fuite",
  montant: "450.00" as unknown as number,
  date_envoi: "2026-03-01",
  statut: "en_attente",
  date_reponse: null,
  consentement: true,
  desinscrit: false,
  relances: [
    { date: "2026-03-04", objet: "b", texte: "" },
    { date: "2026-03-02", objet: "a", texte: "" },
  ],
};

it("convertit une ligne Supabase en devis et inversement", () => {
  const d = versDevis(ligne);
  expect(d.montant).toBe(450);
  expect(d.dateReponse).toBeUndefined();
  expect(d.relances.map((r) => r.objet)).toEqual(["a", "b"]);
  expect(versLigne(d, "e1")).toMatchObject({ entreprise_id: "e1", client_email: "a@exemple.fr", montant: 450, consentement: true });
});
