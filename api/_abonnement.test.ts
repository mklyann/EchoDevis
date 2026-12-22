import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET, POST } from "./abonnement.js";
import { DELETE } from "./compte.js";

const supprimer = vi.fn(async () => ({ error: null }));
vi.mock("./_supabase.js", () => {
  const entreprise = { id: "e1", nom: "Morel", abonnements: { client_stripe: "cus_1" } };
  // Attendue telle quelle, la requête renvoie une liste ; avec maybeSingle, une seule ligne.
  const requete = Object.assign(Promise.resolve({ data: [entreprise], error: null }), {
    select: () => requete,
    eq: () => requete,
    maybeSingle: async () => ({ data: entreprise, error: null }),
  }) as unknown as Record<string, () => unknown>;
  return { admin: () => ({ from: () => requete, auth: { admin: { deleteUser: supprimer } } }), compteConnecte: async () => ({ id: "u1", email: "a@exemple.fr" }) };
});

const appels: string[] = [];
let actif = true;
let panne = false;
const abonnement = () => ({ id: "sub_1", status: "active", cancel_at_period_end: false, cancel_at: null, items: { data: [{ current_period_end: 1800000000 }] } });

beforeEach(() => {
  appels.length = 0;
  actif = true;
  panne = false;
  supprimer.mockClear();
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubEnv("STRIPE_SECRET_KEY", "cle");
  vi.stubEnv("STRIPE_PRICE", "price_1");
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    appels.push(`${init.method} ${url.split("/v1/")[1].split("?")[0]} ${init.body ?? ""}`.trim());
    if (panne) return new Response("", { status: 500 });
    return Response.json(init.method === "GET" ? { data: actif ? [abonnement()] : [] } : { url: "https://checkout.stripe.com/x" });
  });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const agir = (action: string) => POST(new Request("https://exemple.fr/api/abonnement", { method: "POST", body: JSON.stringify({ action }) }));
const requete = () => new Request("https://exemple.fr/api");

it("ne propose et n'appelle rien tant que le paiement n'est pas ouvert", async () => {
  vi.stubEnv("STRIPE_PRICE", "");
  expect(await (await GET(requete())).json()).toEqual({ ouvert: false });
  expect((await agir("payer")).status).toBe(503);
  expect(appels).toEqual([]);
});

it("ouvre le paiement, mais jamais un deuxième abonnement", async () => {
  expect((await agir("payer")).status).toBe(409);
  actif = false;
  expect(await (await agir("payer")).json()).toEqual({ url: "https://checkout.stripe.com/x" });
  expect(appels.at(-1)).toContain("line_items%5B0%5D%5Bprice%5D=price_1");
});

it("résilie à la fin du mois payé et signale une panne", async () => {
  expect((await agir("resilier")).status).toBe(200);
  expect(appels).toContain("POST subscriptions/sub_1 cancel_at_period_end=true");
  panne = true;
  expect((await agir("resilier")).status).toBe(502);
});

it("n'efface pas le compte si l'abonnement n'a pas pu être arrêté", async () => {
  panne = true;
  expect((await DELETE(requete())).status).toBe(502);
  expect(supprimer).not.toHaveBeenCalled();
  panne = false;
  expect((await DELETE(requete())).status).toBe(204);
  expect(appels.at(-1)).toBe("DELETE customers/cus_1");
});
