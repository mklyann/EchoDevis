import { describe, expect, it } from "vitest";
import { aTraiter, prochaineAction } from "./relances.js";
import { Devis } from "./types.js";

const base: Devis = {
  id: "1",
  numero: "D-001",
  client: { nom: "Petit", prenom: "Anne", email: "a@exemple.fr", ville: "Lyon" },
  travaux: "Remplacement d'un chauffe-eau",
  montant: 1800,
  dateEnvoi: "2026-03-01",
  statut: "en_attente",
  relances: [],
};

const relance = (date: string) => ({ date, objet: "", texte: "" });

describe("prochaineAction", () => {
  it("ne relance jamais un devis sans l'accord du client", () => {
    expect(prochaineAction({ ...base, consentement: false }, "2026-03-05")).toBeNull();
    expect(prochaineAction({ ...base, consentement: true }, "2026-03-05")).toMatchObject({ numero: 1 });
  });

  it("s'arrête quand le client a répondu, même sans accepter ni refuser", () => {
    expect(prochaineAction({ ...base, statut: "repondu" }, "2026-03-05")).toBeNull();
  });

  it("n'envoie rien le jour du devis", () => {
    expect(prochaineAction(base, "2026-03-01")).toBeNull();
  });

  it("demande la première relance à J+1 et compte le retard", () => {
    expect(prochaineAction(base, "2026-03-02")).toEqual({ type: "relance", numero: 1, prevue: "2026-03-02", retard: 0 });
    expect(prochaineAction(base, "2026-03-04")).toMatchObject({ numero: 1, retard: 2 });
  });

  it("passe à la relance suivante une fois la précédente envoyée", () => {
    const d = { ...base, relances: [relance("2026-03-02")] };
    expect(prochaineAction(d, "2026-03-03")).toBeNull();
    expect(prochaineAction(d, "2026-03-04")).toMatchObject({ numero: 2 });
  });

  it("espace les relances d'un vieux devis au lieu de les envoyer d'un coup", () => {
    const vieux = { ...base, dateEnvoi: "2026-02-10" };
    expect(prochaineAction(vieux, "2026-03-01")).toMatchObject({ numero: 1 });
    const apres1 = { ...vieux, relances: [relance("2026-03-01")] };
    expect(prochaineAction(apres1, "2026-03-01")).toBeNull();
    expect(prochaineAction(apres1, "2026-03-02")).toBeNull();
    expect(prochaineAction(apres1, "2026-03-03")).toEqual({ type: "relance", numero: 2, prevue: "2026-03-03", retard: 0 });
  });

  it("propose de classer le devis après trois relances et 14 jours", () => {
    const d = { ...base, relances: ["2026-03-02", "2026-03-04", "2026-03-08"].map(relance) };
    expect(prochaineAction(d, "2026-03-10")).toBeNull();
    expect(prochaineAction(d, "2026-03-15")).toEqual({ type: "cloture", jours: 14 });
  });

  it("arrête la séquence quand le client se désinscrit", () => {
    expect(prochaineAction({ ...base, desinscrit: true }, "2026-03-04")).toBeNull();
  });

  it("arrête la séquence dès que le client répond", () => {
    for (const statut of ["accepte", "refuse", "perdu"] as const) {
      expect(prochaineAction({ ...base, statut }, "2026-03-04")).toBeNull();
    }
  });
});

it("aTraiter trie du plus ancien au plus récent", () => {
  const list = [base, { ...base, id: "2", dateEnvoi: "2026-02-27" }, { ...base, id: "3", dateEnvoi: "2026-03-08" }];
  expect(aTraiter(list, "2026-03-05").map((x) => x.devis.id)).toEqual(["2", "1"]);
});
