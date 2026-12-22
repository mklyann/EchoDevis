import { beforeEach, expect, it, vi } from "vitest";
import { addDays } from "../src/lib/dates.js";
import { PLAFOND_JOUR } from "../src/lib/relances.js";
import { aujourdhui } from "./_envoi.js";
import { POST } from "./envoi.js";

const hier = addDays(aujourdhui(), -1);
const ligne = (id: string, over = {}) => ({
  id, numero: id, client_prenom: "Léa", client_nom: "Roux", client_email: `${id}@exemple.fr`, client_ville: "", travaux: "Fuite", montant: 300,
  date_envoi: hier, statut: "en_attente", date_reponse: null, consentement: true, desinscrit: false, relances: [], ...over,
});
const etat = vi.hoisted(() => ({ entreprise: {} as Record<string, unknown>, attente: 0, documents: null as { devis_id: string; nom: string }[] | null, ecrits: [] as unknown[], envois: [] as Record<string, string>[], resend: 200 }));

vi.mock("./_supabase.js", () => ({
  compteConnecte: async (r: Request) => (r.headers.get("authorization") ? { id: "u1" } : null),
  admin: () => ({
    auth: { admin: { getUserById: async () => ({ data: { user: { email: "compte@exemple.fr" } }, error: null }) } },
    rpc: async () => ({ data: etat.attente, error: null }),
    from: (table: string) => ({
      select: () => ({ in: async () => ({ data: etat.documents, error: null }), eq: () => ({ eq: () => ({ maybeSingle: async () => ({ data: etat.entreprise, error: null }) }) }) }),
      insert: (v: object) => (etat.ecrits.push([table, "insert", v]), { error: null, select: () => ({ single: async () => ({ data: { id: "r1", ...v }, error: null }) }) }),
      delete: () => ({ eq: async () => etat.ecrits.push([table, "delete"]) }),
      update: (v: object) => {
        etat.ecrits.push([table, "update", v]);
        const fin: object = { error: null, eq: () => fin, is: () => fin, like: () => fin };
        return fin;
      },
    }),
  }),
}));

beforeEach(() => {
  const devis = [ligne("du"), ligne("refus", { consentement: false }), ligne("supprime", { supprime_le: hier }), ligne("fait", { relances: [{ date: aujourdhui(), objet: "", texte: "" }] })];
  Object.assign(etat, { attente: 0, documents: null, ecrits: [], envois: [], resend: 200 });
  etat.entreprise = { id: "e1", nom: "Morel", signataire: "Julien", telephone: "", email_reponse: "artisan@exemple.fr", couleur: "#14708a", logo_url: null, envoi_auto: true, devis };
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubEnv("RESEND_API_KEY", "cle");
  vi.stubEnv("RESEND_FROM", "relances@exemple.fr");
  vi.stubEnv("ANTHROPIC_API_KEY", "");
  vi.stubGlobal("fetch", async (_: string, init: RequestInit) => {
    etat.envois.push(JSON.parse(String(init.body)));
    return new Response("{}", { status: etat.resend });
  });
});

const demander = async (corps: object, headers: Record<string, string> = { authorization: "Bearer x" }) => {
  const r = await POST(new Request("https://exemple.fr/api/envoi", { method: "POST", headers, body: JSON.stringify(corps) }));
  return [r.status, (await r.json()).texte];
};

it("envoie la relance demandée et la note comme automatique", async () => {
  expect((await demander({ devis: "du" }))[0]).toBe(200);
  expect(etat.envois.map((e) => e.to)).toEqual([["du@exemple.fr"]]);
  expect(etat.ecrits).toMatchObject([["relances", "insert", { devis_id: "du", envoi_auto: true }]]);
});

it("n'envoie jamais sans accord, après suppression, deux fois le même jour, sans envoi automatique ou sans compte", async () => {
  for (const devis of ["refus", "supprime", "fait", "inconnu"]) expect((await demander({ devis }))[0]).toBe(409);
  etat.entreprise.envoi_auto = false;
  expect((await demander({ devis: "du" }))[0]).toBe(403);
  expect((await demander({ devis: "du" }, {}))[0]).toBe(401);
  expect(etat.envois).toEqual([]);
});

it("envoie le message validé tel quel, avec notre lien de désinscription, même sans envoi automatique", async () => {
  etat.entreprise.envoi_auto = false;
  const texte = "Bonjour Léa,\n\nToujours partante ?\n\nLien effacé par erreur";
  expect((await demander({ devis: "du", objet: "Votre fuite\r\nBcc: x@y.fr", texte }))[0]).toBe(200);
  expect(etat.envois[0]).toMatchObject({ subject: "Votre fuite Bcc: x@y.fr", text: expect.stringMatching(/^Bonjour Léa,[^]*\/api\/desinscription\?d=du$/) });
  // Le nom du produit ne figure que dans l'adresse des liens.
  expect(JSON.stringify(etat.envois[0]).replace(/https:\/\/echodevis\.fr\//g, "")).not.toMatch(/chodevis/i);
  expect(etat.ecrits).toMatchObject([["relances", "insert", { devis_id: "du", validee: true }]]);
  expect(etat.ecrits[0]).not.toMatchObject([, , { envoi_auto: true }]);
  expect((await demander({ devis: "du", objet: " ", texte }))[0]).toBe(400);
  expect((await demander({ devis: "refus", objet: "a", texte }))[0]).toBe(409);
  expect(etat.envois.length).toBe(1);
});

it("s'arrête au plafond du jour, sans compter les relances de la messagerie", async () => {
  const faites = (n: number, over: object) => Array.from({ length: n }, (_, i) => ligne(`f${i}`, { relances: [{ date: aujourdhui(), objet: "", texte: "", ...over }] }));
  etat.entreprise.devis = [ligne("du"), ...faites(PLAFOND_JOUR, { validee: true })];
  expect((await demander({ devis: "du" }))[0]).toBe(429);
  etat.entreprise.devis = [ligne("du"), ...faites(PLAFOND_JOUR, {})];
  expect((await demander({ devis: "du" }))[0]).toBe(200);
});

it("explique un échec en français et libère la relance", async () => {
  etat.resend = 422;
  expect(await demander({ devis: "du" })).toEqual([502, expect.stringContaining("refuse cette adresse")]);
  expect(etat.ecrits.slice(1)).toMatchObject([["relances", "delete"], ["devis", "update", { echec_raison: expect.stringContaining("refuse cette adresse") }]]);
});

it("envoie l'essai à l'artisan seulement, avec signature et désinscription, dans la limite prévue", async () => {
  expect((await demander({}))[0]).toBe(200);
  expect(etat.envois[0]).toMatchObject({ to: ["artisan@exemple.fr"], subject: expect.stringMatching(/^\[Essai\] Votre devis ESSAI-/), html: expect.stringMatching(/Morel[^]*Lire et signer le devis<\/a>[^]*Se désinscrire/) });
  expect(etat.ecrits.map((e) => (e as string[]).slice(0, 2).join(" "))).toEqual(["devis update", "devis insert", "documents insert", "relances insert"]);
  expect((etat.ecrits[2] as unknown[])[2]).toMatchObject({ contenu: expect.stringMatching(/^JVBERi/) });
  etat.attente = 120;
  expect(await demander({})).toEqual([429, "Trop d'essais à la suite."]);
});

it("efface l'essai qui n'est pas parti", async () => {
  etat.resend = 403;
  expect((await demander({}))[0]).toBe(502);
  expect(etat.ecrits.at(-1)).toEqual(["devis", "delete"]);
});

it("envoie une alerte de test au compte, sans toucher aux devis", async () => {
  expect(await demander({ alerte: true })).toEqual([200, expect.stringContaining("compte@exemple.fr")]);
  expect(etat.envois[0]).toMatchObject({ to: ["compte@exemple.fr"], from: expect.stringMatching(/^Morel </), text: expect.stringContaining("/app?entreprise=e1") });
  expect(etat.ecrits).toEqual([["alertes", "insert", { entreprise_id: "e1", type: "test", echec: null }]]);
});

it("n'ajoute le lien de signature qu'avec un PDF, et en phase de test seulement vers l'entreprise elle-même", async () => {
  etat.documents = [{ devis_id: "du", nom: "devis.pdf" }];
  await demander({ devis: "du" });
  expect(etat.envois[0].text).not.toContain("signature?d=");
  etat.entreprise.devis = [ligne("du", { client_email: "Artisan@exemple.fr" })];
  await demander({ devis: "du", objet: "a", texte: "Bonjour" });
  expect(etat.envois[1]).toMatchObject({ text: expect.stringMatching(/^Bonjour\n\nLire et signer[^\n]*signature\?d=du\n\nNe plus/), html: expect.stringContaining("Lire et signer le devis</a>") });
});
