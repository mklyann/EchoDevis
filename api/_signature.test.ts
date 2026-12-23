import { beforeEach, expect, it, vi } from "vitest";

const ID = "00000000-0000-4000-8000-000000000001";
const etat = vi.hoisted(() => ({ devis: {} as Record<string, unknown>, resultat: "signe", appels: [] as unknown[] }));
const alerter = vi.hoisted(() => vi.fn());
const envoyerCourriel = vi.hoisted(() => vi.fn());
vi.mock("./_alerte.js", () => ({ alerter }));
vi.mock("./_courriel.js", () => ({ envoyerCourriel }));
vi.mock("./_supabase.js", () => ({
  admin: () => ({
    rpc: async (nom: string, args: object) => (etat.appels.push([nom, args]), { data: etat.resultat, error: null }),
    from: (table: string) => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: etat.devis, error: null }),
          single: async () => ({
            data: table === "documents" ? { contenu: "JVBERi0=" } : { signataire: "Léa Roux", signe_le: "2026-12-22T02:00:00Z", numero: "D-1", empreinte: "abc", ip: "", email: "moi@exemple.fr", travaux: "Fuite", montant: 300 },
            error: null,
          }),
        }),
      }),
    }),
  }),
}));

import { GET, POST } from "./signature.js";

const url = `https://exemple.fr/api/signature?d=${ID}`;
const signer = (champs: Record<string, string>) => POST(new Request(url, { method: "POST", body: new URLSearchParams(champs) }));

beforeEach(() => {
  vi.clearAllMocks();
  Object.assign(etat, { resultat: "signe", appels: [] });
  etat.devis = {
    numero: "D-1", travaux: "Fuite", montant: 300, statut: "en_attente", supprime_le: null, client_email: "Moi@exemple.fr", entreprise_id: "e1",
    entreprises: { proprietaire: "u1", nom: "Morel", couleur: "#14708a", logo_url: null, email_reponse: "moi@exemple.fr" }, documents: { nom: "devis.pdf", empreinte: "abc" }, signatures: null,
  };
});

it("ouvrir la page ou le PDF ne signe rien", async () => {
  expect(await (await GET(new Request(url))).text()).toContain("Signer le devis");
  expect((await GET(new Request(`${url}&pdf=1`))).headers.get("content-type")).toBe("application/pdf");
  expect(etat.appels).toEqual([]);
});

it("pendant l'essai, le devis d'un vrai client ne se signe pas", async () => {
  etat.devis.client_email = "client@exemple.fr";
  expect((await GET(new Request(url))).status).toBe(404);
  expect((await signer({ signataire: "Léa Roux", accord: "oui", empreinte: "abc" })).status).toBe(404);
  expect(etat.appels).toEqual([]);
});

it("demande un nom et l'accord, puis prévient l'artisan et envoie la copie une seule fois", async () => {
  expect((await signer({ signataire: "Léa Roux" })).status).toBe(400);
  expect(etat.appels).toEqual([]);
  expect(await (await signer({ signataire: " Léa  Roux ", accord: "oui", empreinte: "abc" })).text()).toContain("Devis signé");
  expect(etat.appels).toEqual([["signer_devis", { p_devis: ID, p_signataire: "Léa Roux", p_ip: "", p_empreinte: "abc" }]]);
  etat.resultat = "deja";
  await signer({ signataire: "Léa Roux", accord: "oui", empreinte: "abc" });
  expect(alerter).toHaveBeenCalledTimes(1);
  expect(envoyerCourriel.mock.calls).toMatchObject([[{ a: "moi@exemple.fr", pdf: { contenu: expect.stringMatching(/^JVBERi0/) } }]]);
});

it("refuse un PDF remplacé et un devis fermé", async () => {
  const champs = { signataire: "Léa Roux", accord: "oui", empreinte: "abc" };
  etat.resultat = "change";
  expect((await signer(champs)).status).toBe(409);
  etat.devis.statut = "refuse";
  expect((await signer(champs)).status).toBe(410);
  expect(alerter).not.toHaveBeenCalled();
});
