import { beforeEach, expect, it, vi } from "vitest";
import { POST } from "./connexion.js";

const etat = vi.hoisted(() => ({ attente: 0 as number | null, liens: 0 }));
vi.mock("./_supabase.js", () => ({
  admin: () => ({
    rpc: async () => (etat.attente === null ? { data: null, error: { message: "function not found" } } : { data: etat.attente, error: null }),
    auth: { admin: { generateLink: async () => (etat.liens++, { data: { properties: { hashed_token: "h4sh", email_otp: "123456" } }, error: null }) } },
  }),
}));

let envois: { to: string[]; subject: string; text: string; html: string }[] = [];
let statutResend = 200;
beforeEach(() => {
  Object.assign(etat, { attente: 0, liens: 0 });
  envois = [];
  statutResend = 200;
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubEnv("RESEND_API_KEY", "cle");
  vi.stubEnv("RESEND_FROM", "connexion@exemple.fr");
  vi.stubEnv("APP_URL", "https://exemple.fr");
  vi.stubGlobal("fetch", async (_: string, init: RequestInit) => {
    envois.push(JSON.parse(String(init.body)));
    return new Response("{}", { status: statutResend });
  });
});

const demander = async (email: unknown) => {
  const r = await POST(new Request("https://exemple.fr/api/connexion", { method: "POST", body: JSON.stringify({ email }) }));
  return { status: r.status, ...(await r.json()) };
};

it("envoie un lien et un code, en français", async () => {
  expect(await demander(" Yann+devis@Exemple.fr ")).toEqual({ status: 200, chiffres: 6 });
  expect(envois[0]).toMatchObject({ to: ["yann+devis@exemple.fr"], subject: "Votre lien de connexion ÉchoDevis" });
  expect(envois[0].text).toContain("https://exemple.fr/app#jeton=h4sh&email=yann%2Bdevis%40exemple.fr");
  for (const corps of [envois[0].text, envois[0].html]) expect(corps).toMatch(/6 chiffres[^]*123456[^]*60 minutes[^]*pas demandé cet e-mail/);
});

it("n'envoie rien quand il faut attendre, quand l'adresse est fausse ou quand la base n'est pas à jour", async () => {
  etat.attente = 120;
  expect(await demander("a@exemple.fr")).toEqual({ status: 429, code: "trop_de_demandes", attente: 120 });
  etat.attente = null;
  expect(await demander("a@exemple.fr")).toMatchObject({ status: 503 });
  for (const faux of ["", "a", "a@b", "a@b.fr, c@d.fr", "<a@b.fr>", 12, null]) expect(await demander(faux)).toMatchObject({ status: 400 });
  expect(envois).toEqual([]);
  expect(etat.liens).toBe(0);
});

it("signale un envoi refusé", async () => {
  statutResend = 403;
  expect(await demander("a@exemple.fr")).toEqual({ status: 502, code: "envoi_impossible" });
});
