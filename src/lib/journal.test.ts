import { expect, it } from "vitest";
import { genererDemo } from "./demo.js";
import { journal, journalCsv } from "./journal.js";
import { CALENDRIER, echeances } from "./relances.js";
import { Devis } from "./types.js";

const today = "2026-03-10";
const devis = (over: Partial<Devis>): Devis => ({ ...genererDemo(today)[0], relances: [], statut: "en_attente", dateReponse: undefined, dateEnvoi: "2026-03-01", ...over });
const r = (date: string, envoi_auto = false) => ({ date, objet: "", texte: "", envoi_auto });

it("liste les envois, les échecs et les arrêts, du plus récent au plus ancien", () => {
  const lignes = journal([
    devis({ id: "a", relances: [r("2026-03-02", true)], statut: "accepte", dateReponse: "2026-03-05" }),
    devis({ id: "b", echecLe: "2026-03-04" }),
    devis({ id: "c", consentement: false, arreteLe: "2026-03-01" }),
  ]);
  expect(lignes.map((e) => [e.devis.id, e.type, e.date, e.detail.split(".")[0]])).toEqual([
    ["a", "arret", "2026-03-05", "Le client a répondu, devis accepté"],
    ["b", "echec", "2026-03-04", "L'envoi a échoué"],
    ["a", "envoi", "2026-03-02", "Envoyée par ÉchoDevis"],
    ["c", "arret", "2026-03-01", "Pas d'accord : jamais relancé"],
  ]);
});

it("donne une raison à chaque devis qui ne sera plus relancé, et à eux seuls", () => {
  const list = genererDemo(today).map((d, i) => ({ ...d, desinscrit: i % 7 === 0, nePasRelancer: i % 5 === 0, desinscritTout: i === 3 }));
  const arretes = new Set(journal(list).filter((e) => e.type === "arret").map((e) => e.devis.id));
  const prevus = new Set(echeances(list, today).map((e) => e.devis.id));
  for (const d of list.filter((d) => d.relances.length < CALENDRIER.length)) expect(arretes.has(d.id)).toBe(!prevus.has(d.id));
});

it("garde la trace d'un devis supprimé, sans le relancer ni oublier un refus", () => {
  const supprime = devis({ id: "a", relances: [r("2026-03-02", true)], desinscrit: true, desinscritTout: true, supprimeLe: "2026-03-05" });
  const suivant = devis({ id: "b", client: supprime.client });
  expect(journal([supprime]).map((e) => e.titre)).toEqual(["Devis supprimé", "Relances arrêtées", "Relance 1 sur 3 envoyée (automatique)"]);
  expect(journal([{ ...supprime, desinscrit: false, desinscritTout: false }])[0]).toMatchObject({ date: "2026-03-05", type: "suppression" });
  expect(journal([devis({ supprimeLe: "2026-03-05" })])).toMatchObject([{ type: "suppression", detail: "Aucune relance n'avait été envoyée." }]);
  expect(echeances([supprime, suivant], today)).toEqual([]);
});

it("exporte le journal en CSV, sans formule exécutable", () => {
  const client = { prenom: "=1+1", nom: 'Le "Grand"', email: "a@exemple.fr", ville: "" };
  const [entete, auto, validee] = journalCsv(journal([devis({ numero: "D-1", client, relances: [r("2026-03-02"), r("2026-03-04", true)].map((x, i) => ({ ...x, validee: !i })) })])).split("\r\n");
  expect(entete).toBe('\ufeff"Date";"Client";"Devis";"Manuelle ou automatique";"Statut";"Détail"');
  expect(auto).toBe(`"04/03/2026";"'=1+1 Le ""Grand""";"D-1";"automatique";"Envoyée";"Relance 2 sur 3 envoyée (automatique). Envoyée par ÉchoDevis"`);
  expect(validee).toContain('"manuelle";"Envoyée";"Relance 1 sur 3 envoyée (manuelle). Validée par vous');
});

it("garde la preuve d'un devis signé en ligne, et ne le relance plus", () => {
  const signe = devis({ statut: "en_attente", signature: { signataire: "Léa Roux", signeLe: "2026-03-05T23:30:00Z", ip: "1.2.3.4", empreinte: "abc" } });
  expect(journal([signe])[0]).toMatchObject({ type: "signature", date: "2026-03-06", detail: expect.stringMatching(/Léa Roux.*1\.2\.3\.4.*abc/) });
  expect(echeances([signe], today)).toEqual([]);
});

it("montre les alertes reçues par l'artisan, à l'heure de Paris", () => {
  const d = devis({ alertes: [{ type: "signature", date: "2026-03-05T23:30:00Z", echec: null }, { type: "echec", date: "2026-03-04T08:00:00Z", echec: "Refusée." }] });
  expect(journal([d])).toMatchObject([
    { type: "alerte", date: "2026-03-06", titre: "Alerte envoyée : devis signé" },
    { type: "alerte", date: "2026-03-04", titre: "Alerte non partie : relance non partie", detail: "Refusée." },
  ]);
});
