import { describe, expect, it } from "vitest";
import { aTraiter, echeances, departAutomatique } from "./relances.js";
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

const prochaineAction = (d: Devis, today: string) => aTraiter([d], today)[0]?.action ?? null;

describe("prochaine action", () => {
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
    expect(prochaineAction(base, "2026-03-02")).toEqual({ type: "relance", numero: 1, retard: 0 });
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
    expect(prochaineAction(apres1, "2026-03-03")).toEqual({ type: "relance", numero: 2, retard: 0 });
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
  const autre = { ...base.client, email: "b@exemple.fr" };
  const list = [base, { ...base, id: "2", client: autre, dateEnvoi: "2026-02-27" }, { ...base, id: "3", dateEnvoi: "2026-03-08" }];
  expect(aTraiter(list, "2026-03-05").map((x) => x.devis.id)).toEqual(["2", "1"]);
});

describe("une relance par jour et par client", () => {
  const autre = { ...base, id: "2", numero: "D-002", client: { ...base.client, email: " A@exemple.fr" } };

  it("ne propose qu'un devis par client, l'autre passe au lendemain", () => {
    expect(aTraiter([base, autre], "2026-03-05").map((x) => x.devis.id)).toEqual(["1"]);
    expect(echeances([base, autre], "2026-03-05")[1]).toMatchObject({ prevue: "2026-03-06", decalee: true });
  });

  it("fait passer le devis le plus ancien d'abord, même si l'autre est plus en retard sur sa relance", () => {
    const ancien = { ...autre, dateEnvoi: "2026-02-20", relances: [relance("2026-02-21"), relance("2026-03-01")] };
    expect(aTraiter([base, ancien], "2026-03-05").map((x) => x.devis.id)).toEqual(["2"]);
    expect(echeances([base, ancien], "2026-03-05")[1]).toMatchObject({ devis: { id: "1" }, prevue: "2026-03-06", decalee: true });
  });

  it("n'écrit plus jamais à un client qui a tout arrêté, même pour un devis créé ensuite", () => {
    const stop = { ...base, desinscrit: true, desinscritTout: true };
    expect(aTraiter([stop, autre], "2026-03-05")).toEqual([]);
  });

  it("tient compte d'une relance déjà partie aujourd'hui, même sur un devis clos", () => {
    const relance1 = { ...base, statut: "repondu" as const, relances: [relance("2026-03-05")] };
    expect(aTraiter([relance1, autre], "2026-03-05")).toEqual([]);
    expect(aTraiter([relance1, autre], "2026-03-06").map((x) => x.devis.id)).toEqual(["2"]);
  });

  it("laisse passer deux clients différents le même jour", () => {
    const voisin = { ...autre, client: { ...base.client, email: "b@exemple.fr" } };
    expect(aTraiter([base, voisin], "2026-03-05")).toHaveLength(2);
  });
});

it("respecte l'arrêt décidé par l'artisan", () => {
  expect(aTraiter([{ ...base, nePasRelancer: true }], "2026-03-05")).toEqual([]);
});

it("annonce le prochain départ du matin", () => {
  const heure = new Date("2026-03-10T07:00:00Z").getHours();
  expect(departAutomatique(new Date("2026-03-10T05:00:00Z"))).toBe(`aujourd'hui entre ${heure} h et ${heure + 1} h`);
  expect(departAutomatique(new Date("2026-03-10T09:00:00Z"))).toMatch(/^demain/);
});
