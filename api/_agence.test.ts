import { beforeEach, expect, it, vi } from "vitest";
import { CONTACT } from "../src/lib/contact.js";
import { POST } from "./agence.js";

const etat = vi.hoisted(() => ({ attente: 0 }));
vi.mock("./_supabase.js", () => ({ admin: () => ({ rpc: async () => ({ data: etat.attente, error: null }) }) }));
let envois: Record<string, unknown>[] = [];

beforeEach(() => {
  envois = [];
  etat.attente = 0;
  vi.stubEnv("RESEND_API_KEY", "cle");
  vi.stubEnv("RESEND_FROM", "relances@exemple.fr");
  vi.stubGlobal("fetch", async (_: string, init: RequestInit) => (envois.push(JSON.parse(String(init.body))), new Response("{}")));
});

const demander = async (corps: object) => (await POST(new Request("https://exemple.fr/api/agence", { method: "POST", body: JSON.stringify(corps) }))).status;

it("transmet une demande valable, réponse adressée à l'agence", async () => {
  expect(await demander({ agence: "Studio\nNord", email: "Contact@studio.fr", message: "<b>Bonjour</b>" })).toBe(200);
  expect(envois[0]).toMatchObject({ to: [CONTACT], reply_to: "contact@studio.fr", subject: "Demande de pilote agence : Studio Nord", html: expect.stringContaining("&lt;b&gt;") });
});

it("refuse une demande incomplète ou trop fréquente", async () => {
  expect(await demander({ agence: "", email: "a@b.fr" })).toBe(400);
  expect(await demander({ agence: "Studio", email: "non" })).toBe(400);
  etat.attente = 120;
  expect(await demander({ agence: "Studio", email: "a@b.fr" })).toBe(429);
  expect(envois).toEqual([]);
});
