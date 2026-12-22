import { beforeEach, expect, it, vi } from "vitest";
import type { admin } from "./_supabase.js";
import { alerter } from "./_alerte.js";

let notes: unknown[] = [];
let envois = 0;
let statut = 200;
const db = {
  auth: { admin: { getUserById: async () => ({ data: { user: { email: "compte@exemple.fr" } }, error: null }) } },
  from: () => ({ insert: async (v: unknown[]) => (notes.push(...v), { error: null }) }),
} as unknown as ReturnType<typeof admin>;
const e = { id: "e1", nom: "Morel", logo_url: null, proprietaire: "u1", alerte_signature: false };
const alerte = [{ devisId: "d1", numero: "D-1", texte: "Signé" }];

beforeEach(() => {
  notes = [];
  envois = 0;
  statut = 200;
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubGlobal("fetch", async () => (envois++, new Response("{}", { status: statut })));
});

it("respecte le réglage de l'artisan", async () => {
  await alerter(db, e, "signature", "un devis est signé", alerte);
  expect([envois, notes]).toEqual([0, []]);
});

it("note l'alerte dans le journal, partie ou non", async () => {
  await alerter(db, e, "desinscription", "un client s'est désinscrit", alerte);
  statut = 403;
  await alerter(db, e, "desinscription", "un client s'est désinscrit", alerte);
  expect(notes).toMatchObject([{ devis_id: "d1", type: "desinscription", echec: null }, { echec: expect.stringContaining("pas encore validée") }]);
});
