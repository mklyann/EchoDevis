import { expect, it } from "vitest";
import { statistiques } from "./stats.js";
import { Devis } from "./types.js";

const devis = (over: Partial<Devis>): Devis => ({
  id: Math.random().toString(),
  numero: "D",
  client: { nom: "", prenom: "", email: "", ville: "" },
  travaux: "",
  montant: 1000,
  dateEnvoi: "2026-01-10",
  statut: "en_attente",
  relances: [],
  ...over,
});

const r = (date: string) => ({ date, objet: "", texte: "" });

it("calcule les taux et la part des réponses obtenues après relance", () => {
  const s = statistiques([
    devis({ statut: "accepte", dateReponse: "2026-01-12", montant: 2000 }),
    devis({ statut: "refuse", dateReponse: "2026-01-20", relances: [r("2026-01-15")] }),
    devis({ statut: "accepte", dateReponse: "2026-01-16", relances: [r("2026-01-15"), r("2026-01-22")] }),
    devis({ statut: "en_attente", montant: 500, dateEnvoi: "2026-02-03" }),
  ]);

  expect(s.tauxReponse).toBe(0.75);
  expect(s.tauxSignature).toBe(0.5);
  expect(s.partApresRelance).toBeCloseTo(2 / 3);
  expect(s).toMatchObject({ relances: 2, reponsesApresRelance: 2, signesApresRelance: 1, montantApresRelance: 1000 });
  expect(s.parRelance.map((x) => x.reponses)).toEqual([1, 2, 0, 0]);
  expect(s.delaiMoyen).toBeCloseTo((2 + 10 + 6) / 3);
  expect(s.montantSigne).toBe(3000);
  expect(s.montantEnAttente).toBe(500);
  expect(s.parMois).toEqual([
    { mois: "2026-01-01", envoyes: 3, reponses: 3 },
    { mois: "2026-02-01", envoyes: 1, reponses: 0 },
  ]);
});

it("renvoie des zéros sans devis", () => {
  expect(statistiques([])).toMatchObject({ tauxReponse: 0, partApresRelance: 0, delaiMoyen: 0 });
});
