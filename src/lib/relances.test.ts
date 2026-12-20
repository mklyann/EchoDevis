import { describe, expect, it } from "vitest";
import { aTraiter, prochaineAction } from "./relances";
import { Devis } from "./types";

const base: Devis = {
  id: "1",
  numero: "D-001",
  client: { nom: "Petit", prenom: "Anne", email: "a@exemple.fr", ville: "Lyon", professionnel: false },
  travaux: "Remplacement d'un chauffe-eau",
  montant: 1800,
  dateEnvoi: "2026-03-01",
  statut: "en_attente",
  relances: [],
};

const relance = (date: string) => ({ date, objet: "", texte: "" });

describe("prochaineAction", () => {
  it("attend avant la première relance", () => {
    expect(prochaineAction(base, "2026-03-05")).toBeNull();
  });

  it("demande la première relance à J+5 et compte le retard", () => {
    expect(prochaineAction(base, "2026-03-06")).toEqual({ type: "relance", numero: 1, prevue: "2026-03-06", retard: 0 });
    expect(prochaineAction(base, "2026-03-09")).toMatchObject({ numero: 1, retard: 3 });
  });

  it("passe à la relance suivante une fois la précédente envoyée", () => {
    const d = { ...base, relances: [relance("2026-03-06")] };
    expect(prochaineAction(d, "2026-03-10")).toBeNull();
    expect(prochaineAction(d, "2026-03-13")).toMatchObject({ numero: 2 });
  });

  it("propose de classer le devis après trois relances et 30 jours", () => {
    const d = { ...base, relances: ["2026-03-06", "2026-03-13", "2026-03-22"].map(relance) };
    expect(prochaineAction(d, "2026-03-25")).toBeNull();
    expect(prochaineAction(d, "2026-03-31")).toEqual({ type: "cloture", jours: 30 });
  });

  it("ignore les devis qui ont reçu une réponse", () => {
    expect(prochaineAction({ ...base, statut: "accepte" }, "2026-04-30")).toBeNull();
  });
});

it("aTraiter trie du plus ancien au plus récent", () => {
  const list = [base, { ...base, id: "2", dateEnvoi: "2026-02-20" }, { ...base, id: "3", dateEnvoi: "2026-03-08" }];
  expect(aTraiter(list, "2026-03-10").map((x) => x.devis.id)).toEqual(["2", "1"]);
});
