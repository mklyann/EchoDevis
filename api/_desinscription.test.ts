import { beforeEach, expect, it, vi } from "vitest";

const ID = "00000000-0000-4000-8000-000000000001";
let appels: [string, ...unknown[]][] = [];
let deja = false;
let numero = "D-1";
const alerter = vi.hoisted(() => vi.fn());
vi.mock("./_alerte.js", () => ({ alerter }));

// Faux client Supabase : note chaque appel et renvoie toujours le même devis.
vi.mock("./_supabase.js", () => ({
  admin: () => {
    const data = { numero, client_email: "a_b@exemple.fr", entreprise_id: "e1", client_prenom: "Léa", client_nom: "Roux", desinscrit: deja, desinscrit_tout: deja, entreprises: { nom: "Morel", couleur: "#14708a", logo_url: null, email_reponse: "A_B@exemple.fr" } };
    const requete: object = new Proxy({}, {
      get: (_, nom: string) =>
        nom === "then"
          ? (ok: (r: unknown) => void) => ok({ data, error: null })
          : (...args: unknown[]) => (appels.push([nom, ...args]), requete),
    });
    return requete;
  },
}));

import { GET, POST } from "./desinscription.js";

const url = `https://exemple.fr/api/desinscription?d=${ID}`;
const confirmer = (portee: string) => POST(new Request(url, { method: "POST", body: new URLSearchParams({ portee }) }));
const modifications = () => appels.filter(([nom]) => nom === "update");

beforeEach(() => {
  appels = [];
  deja = false;
  numero = "D-1";
  alerter.mockClear();
});

it("ouvrir le lien sans confirmer ne change rien", async () => {
  const res = await GET(new Request(url));
  expect(await res.text()).toContain("Confirmer l'arrêt des relances pour ce devis");
  expect(modifications()).toEqual([]);
});

it("confirmer arrête ce devis seul", async () => {
  const html = await (await confirmer("devis")).text();
  expect(html).toContain("Relances arrêtées pour ce devis");
  expect(modifications()).toEqual([["update", { desinscrit: true }]]);
  expect(appels.at(-1)).toEqual(["eq", "id", ID]);
});

it("l'option globale vise tous les devis du client dans la même entreprise", async () => {
  const html = await (await confirmer("tout")).text();
  expect(html).toContain("Toutes les relances sont arrêtées");
  expect(modifications()).toEqual([["update", { desinscrit: true, desinscrit_tout: true }]]);
  expect(appels.slice(-2)).toEqual([["eq", "entreprise_id", "e1"], ["ilike", "client_email", "a\\_b@exemple.fr"]]);
});

it("prévient l'artisan une seule fois", async () => {
  await GET(new Request(url));
  expect(alerter).not.toHaveBeenCalled();
  await confirmer("devis");
  expect(alerter.mock.calls[0].slice(2)).toMatchObject(["desinscription", expect.any(String), [{ devisId: ID, numero: "D-1", texte: expect.stringContaining("Léa Roux") }]]);
  deja = true;
  await confirmer("devis");
  await confirmer("tout");
  expect(alerter).toHaveBeenCalledTimes(1);
});

it("refuse une demande incomplète", async () => {
  expect((await confirmer("autre")).status).toBe(400);
  expect(modifications()).toEqual([]);
});

it("sur un essai, « tout arrêter » ne bloque pas l'adresse de l'artisan", async () => {
  numero = "ESSAI-1";
  expect(await (await confirmer("tout")).text()).toContain("Toutes les relances sont arrêtées");
  expect(modifications()).toEqual([["update", { desinscrit: true }]]);
  expect(alerter.mock.calls[0][4][0].texte).toMatch(/^\[Essai\]/);
});
