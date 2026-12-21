import { beforeEach, expect, it, vi } from "vitest";

const ID = "00000000-0000-4000-8000-000000000001";
let appels: [string, ...unknown[]][] = [];

// Faux client Supabase : note chaque appel et renvoie toujours le même devis.
vi.mock("./_supabase.js", () => ({
  admin: () => {
    const data = { numero: "D-1", client_email: "a_b@exemple.fr", entreprise_id: "e1", desinscrit: false, entreprises: { nom: "Morel", couleur: "#14708a", logo_url: null } };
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

it("refuse une demande incomplète", async () => {
  expect((await confirmer("autre")).status).toBe(400);
  expect(modifications()).toEqual([]);
});
