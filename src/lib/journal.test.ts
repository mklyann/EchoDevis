import { expect, it } from "vitest";
import { genererDemo } from "./demo.js";
import { dateHeure, journal, journalCsv } from "./journal.js";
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
  expect(lignes.map((e) => [e.devis?.id, e.type, e.date, e.detail.split(".")[0]])).toEqual([
    ["a", "arret", "2026-03-05", "Le client a répondu, devis accepté"],
    ["b", "echec", "2026-03-04", "L'envoi a échoué"],
    ["a", "envoi", "2026-03-02", "Envoyée par ÉchoDevis"],
    ["c", "arret", "2026-03-01", "Pas d'accord : jamais relancé"],
  ]);
});

it("donne une raison à chaque devis qui ne sera plus relancé, et à eux seuls", () => {
  const list = genererDemo(today).map((d, i) => ({ ...d, desinscrit: i % 7 === 0, nePasRelancer: i % 5 === 0, desinscritTout: i === 3 }));
  const arretes = new Set(journal(list).filter((e) => e.type === "arret").map((e) => e.devis!.id));
  const prevus = new Set(echeances(list, today).map((e) => e.devis.id));
  for (const d of list.filter((d) => d.relances.length < CALENDRIER.length)) expect(arretes.has(d.id)).toBe(!prevus.has(d.id));
});

it("garde la trace d'un devis supprimé, sans le relancer ni oublier un refus", () => {
  const supprime = devis({ id: "a", relances: [r("2026-03-02", true)], desinscrit: true, desinscritTout: true, arreteLe: "2026-03-04", supprimeLe: "2026-03-05" });
  const suivant = devis({ id: "b", client: supprime.client });
  expect(journal([supprime]).map((e) => e.titre)).toEqual(["Devis supprimé", "Client désinscrit", "Relances arrêtées", "Relance 1 sur 3 envoyée (automatique)"]);
  expect(journal([{ ...supprime, desinscrit: false, desinscritTout: false }])[0]).toMatchObject({ date: "2026-03-05", type: "suppression" });
  expect(journal([devis({ supprimeLe: "2026-03-05" })])).toMatchObject([{ type: "suppression", detail: "Aucune relance n'avait été envoyée." }]);
  expect(echeances([supprime, suivant], today)).toEqual([]);
});

it("exporte le journal en CSV, sans formule exécutable", () => {
  const client = { prenom: "=1+1", nom: 'Le "Grand"', email: "a@exemple.fr", ville: "" };
  const [entete, auto, validee] = journalCsv(journal([devis({ numero: "D-1", client, relances: [r("2026-03-02"), r("2026-03-04", true)].map((x, i) => ({ ...x, validee: !i })) })])).split("\r\n");
  expect(entete).toBe('\ufeff"Date";"Client";"E-mail";"Devis";"Manuelle ou automatique";"Statut";"Détail"');
  expect(auto).toBe(`"04/03/2026";"'=1+1 Le ""Grand""";"a@exemple.fr";"D-1";"automatique";"Envoyée";"Relance 2 sur 3 envoyée (automatique). Envoyée par ÉchoDevis"`);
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
    { type: "alerte", date: "2026-03-04", titre: "Alerte non envoyée : relance non envoyée", detail: "Refusée." },
  ]);
});

it("suit l'heure exacte le même jour, sans exception, et date chaque ligne", () => {
  const a = (h: string) => `2026-12-22T${h}:00+00:00`;
  const lignes = journal(
    [
      devis({ id: "refus", dateEnvoi: "2026-12-20", consentement: false, creeA: a("03:34"), arreteA: a("03:34") }),
      // 23 h 30 à Londres le 21, 0 h 30 à Paris le 22.
      devis({ id: "nuit", echecLe: "2026-12-21", echecA: "2026-12-21T23:30:00+00:00" }),
      devis({ id: "signe", statut: "accepte", dateReponse: "2026-12-22", arreteA: a("03:36"), relances: [{ ...r("2026-12-22"), note_le: a("03:35") }], signature: { signataire: "Léa", signeLe: a("03:36"), ip: "", empreinte: "" }, alertes: [{ type: "signature", date: a("03:37"), echec: null }] }),
      devis({ id: "supprime", supprimeLe: "2026-12-22", supprimeA: a("03:40") }),
      // Ancienne ligne : jour connu, heure inconnue. Elle va en bas de son jour.
      devis({ id: "ancien", relances: [r("2026-12-22", true)] }),
    ],
    [{ type: "test", date: a("03:33"), echec: null }],
  );
  expect(lignes.map((e) => [e.devis?.id, e.type, dateHeure(e)])).toEqual([
    ["supprime", "suppression", "22/12/2026 04:40"],
    ["signe", "alerte", "22/12/2026 04:37"],
    ["signe", "signature", "22/12/2026 04:36"],
    ["signe", "arret", "22/12/2026 04:36"],
    ["signe", "envoi", "22/12/2026 04:35"],
    ["refus", "arret", "22/12/2026 04:34"],
    [undefined, "alerte", "22/12/2026 04:33"],
    ["nuit", "echec", "22/12/2026 00:30"],
    ["ancien", "envoi", "22/12/2026"],
  ]);
  expect(journalCsv(lignes).split("\r\n")[7]).toBe('"22/12/2026 04:33";"";"";"";"";"Alerte";"Alerte envoyée : test. E-mail envoyé à votre adresse de connexion."');
});

it("date le refus de tout au jour du refus sur chaque devis du client", () => {
  const vise = devis({ id: "a", desinscrit: true, desinscritTout: true, arreteLe: "2026-03-08" });
  const lignes = journal([vise, devis({ id: "b", client: vise.client, arreteLe: "2026-03-01" }), devis({ id: "c", client: vise.client, arreteLe: "2026-03-09" })]);
  expect(lignes.map((e) => [e.devis?.id, e.date])).toEqual([["c", "2026-03-09"], ["a", "2026-03-08"], ["a", "2026-03-08"], ["b", "2026-03-08"]]);
});

it("exporte chaque ligne du journal, dans le même ordre, avec ses sept colonnes", () => {
  const client = { prenom: "léa", nom: "ROUX", email: "lea@exemple.fr", ville: "Lyon" };
  const signature = { signataire: "Léa Roux", signeLe: "2026-12-22T19:00:00Z", ip: "", empreinte: "a1b2" };
  const entrees = journal(
    [
      devis({ id: "a", numero: "D-1", client, relances: [{ ...r("2026-12-20", true), note_le: "2026-12-20T08:10:00Z" }, { ...r("2026-12-22"), validee: true, note_le: "2026-12-22T18:00:00Z" }], statut: "accepte", dateReponse: "2026-12-22", arreteA: signature.signeLe, signature, alertes: [{ type: "signature", date: "2026-12-22T19:00:05Z", echec: null }] }),
      devis({ id: "b", numero: "D-2", client: { ...client, email: "b@exemple.fr" }, consentement: false, arreteLe: "2026-12-19" }),
      devis({ id: "c", numero: "D-3", client: { ...client, email: "c@exemple.fr" }, echecLe: "2026-12-18", echecRaison: "Adresse refusée.", supprimeLe: "2026-12-21" }),
    ],
    [{ type: "test", date: "2026-12-17T09:00:00Z", echec: null }],
  );
  const lignes = journalCsv(entrees).slice(1).split("\r\n").map((l) => l.slice(1, -1).split('";"'));
  expect(lignes).toEqual([
    ["Date", "Client", "E-mail", "Devis", "Manuelle ou automatique", "Statut", "Détail"],
    ["22/12/2026 20:00", "Léa Roux", "lea@exemple.fr", "D-1", "", "Alerte", "Alerte envoyée : devis signé. E-mail envoyé à votre adresse de connexion."],
    ["22/12/2026 20:00", "Léa Roux", "lea@exemple.fr", "D-1", "", "Devis signé", "Par Léa Roux, le 22 décembre 2026 à 20:00. Empreinte SHA-256 du PDF : a1b2"],
    ["22/12/2026 20:00", "Léa Roux", "lea@exemple.fr", "D-1", "", "Relances arrêtées", "Le client a répondu, devis accepté"],
    ["22/12/2026 19:00", "Léa Roux", "lea@exemple.fr", "D-1", "manuelle", "Envoyée", "Relance 2 sur 3 envoyée (manuelle). Validée par vous, envoyée par ÉchoDevis"],
    ["21/12/2026", "Léa Roux", "c@exemple.fr", "D-3", "", "Devis supprimé", "Aucune relance n'avait été envoyée. (devis supprimé)"],
    ["20/12/2026 09:10", "Léa Roux", "lea@exemple.fr", "D-1", "automatique", "Envoyée", "Relance 1 sur 3 envoyée (automatique). Envoyée par ÉchoDevis"],
    ["19/12/2026", "Léa Roux", "b@exemple.fr", "D-2", "", "Relances arrêtées", "Pas d'accord : jamais relancé"],
    ["18/12/2026", "Léa Roux", "c@exemple.fr", "D-3", "", "Non envoyée", "Adresse refusée. Le client n'a rien reçu, la relance reste à faire. (devis supprimé)"],
    ["17/12/2026 10:00", "", "", "", "", "Alerte", "Alerte envoyée : test. E-mail envoyé à votre adresse de connexion."],
  ]);
});

it("garde la désinscription et la signature, chacune à sa date, dans le journal et le CSV", () => {
  const signe = devis({
    numero: "D-1", desinscrit: true, statut: "accepte", dateReponse: "2026-12-23", arreteA: "2026-12-23T01:50:00Z",
    signature: { signataire: "Léa Roux", signeLe: "2026-12-23T01:50:00Z", ip: "", empreinte: "a1" },
  });
  const lignes = (d: Devis) => journalCsv(journal([d])).split("\r\n").slice(1).map((l) => l.slice(1, -1).split('";"')).map((c) => [c[0], c[5]]);
  const signature = [["23/12/2026 02:50", "Devis signé"], ["23/12/2026 02:50", "Relances arrêtées"]];
  expect(lignes({ ...signe, desinscritA: "2026-12-23T01:45:00Z" })).toEqual([...signature, ["23/12/2026 02:45", "Client désinscrit"]]);
  // Base pas encore à jour : l'heure de l'alerte sert de date.
  expect(lignes({ ...signe, alertes: [{ type: "desinscription", date: "2026-12-23T01:46:00Z", echec: null }] })).toEqual([...signature, ["23/12/2026 02:46", "Alerte"], ["23/12/2026 02:46", "Client désinscrit"]]);
  expect(lignes(signe)).toEqual([...signature, ["Date non connue", "Client désinscrit"]]);
});
