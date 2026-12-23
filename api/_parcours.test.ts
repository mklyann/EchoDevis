import { PDFDocument } from "pdf-lib";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { beforeEach, expect, it, vi } from "vitest";
import { addDays } from "../src/lib/dates.js";
import { versDevis } from "../src/lib/db.js";
import { motsDuPdf } from "../src/lib/lirePdf.js";

// Du vrai e-mail de relance jusqu'au clic du client : les fonctions du serveur s'enchaînent sur une base en mémoire.
type Rang = Record<string, any>;
type Courriel = { from: string; to: string[]; reply_to: string; subject: string; text: string; html: string; attachments?: { filename: string; content: string }[] };
const base = vi.hoisted(() => ({ tables: {} as Record<string, Record<string, any>[]> }));

vi.mock("./_supabase.js", () => {
  const joindre = (table: string, l: Rang): Rang => {
    const de = (t: string) => base.tables[t].filter((x) => x.devis_id === l.id);
    if (table === "entreprises") return { ...l, devis: base.tables.devis.filter((d) => d.entreprise_id === l.id).map((d) => ({ ...d, relances: base.tables.relances.filter((r) => r.devis_id === d.id) })) };
    if (table === "devis") return { ...l, entreprises: base.tables.entreprises.find((e) => e.id === l.entreprise_id), documents: de("documents")[0] ?? null, signatures: de("signatures")[0] ?? null };
    return l;
  };
  const from = (table: string) => {
    const filtres: ((l: Rang) => boolean)[] = [];
    let changement: Rang | undefined;
    let ajout: Rang | undefined;
    const lire = () => {
      if (ajout) return [ajout];
      const lignes = base.tables[table].filter((l) => filtres.every((f) => f(l)));
      if (changement) lignes.forEach((l) => Object.assign(l, changement));
      return lignes.map((l) => joindre(table, l));
    };
    const un = async () => ({ data: lire()[0] ?? null, error: null });
    const q: Rang = {
      select: () => q,
      eq: (c: string, v: unknown) => (filtres.push((l) => l[c] === v), q),
      ilike: (c: string, v: string) => (filtres.push((l) => l[c].toLowerCase() === v.replace(/\\/g, "").toLowerCase()), q),
      in: (c: string, v: unknown[]) => (filtres.push((l) => v.includes(l[c])), q),
      update: (v: Rang) => ((changement = v), q),
      insert: (v: Rang | Rang[]) => {
        for (const l of [v].flat()) base.tables[table].push((ajout = { id: `${table}-${base.tables[table].length}`, ...l }));
        return q;
      },
      single: un,
      maybeSingle: un,
      then: (ok: (r: unknown) => void) => ok({ data: lire(), error: null }),
    };
    return q;
  };
  return {
    compteConnecte: async () => ({ id: "u1" }),
    admin: () => ({
      from,
      auth: { admin: { getUserById: async () => ({ data: { user: { email: "compte@exemple.fr" } }, error: null }) } },
      rpc: async (_: string, p: Rang) => {
        const d = base.tables.devis.find((l) => l.id === p.p_devis)!;
        base.tables.signatures.push({ devis_id: d.id, signataire: p.p_signataire, signe_le: "2026-12-22T19:00:00Z", numero: d.numero, empreinte: p.p_empreinte, ip: "", email: d.client_email, travaux: d.travaux, montant: d.montant });
        d.statut = "accepte";
        return { data: "signe", error: null };
      },
    }),
  };
});

import { aujourdhui } from "./_envoi.js";
import * as desinscription from "./desinscription.js";
import { POST as envoi } from "./envoi.js";
import * as signature from "./signature.js";

const CLIENT = "0b6f7c1e-3d52-4a8e-9f10-5c2d7e8a9b01";
const ESSAI = "7a1c2d3e-4f50-4b61-8c72-9d83ae94bf05";
const LOGO = "https://echodevis.fr/api/logo?e=e1";
let courriels: Courriel[] = [];

const relancer = (devis: string) =>
  envoi(new Request("https://echodevis.fr/api/envoi", { method: "POST", body: JSON.stringify({ entreprise: "e1", devis, objet: "Votre devis", texte: "Bonjour,\n\nAvez-vous pu lire le devis ?" }) }));
const lien = (html: string, texte: string) => html.match(new RegExp(`href="([^"]+)"[^>]*>${texte}<`))![1].replace(/&amp;/g, "&");
const confirmer = (url: string, champs: Record<string, string>) => new Request(url, { method: "POST", body: new URLSearchParams(champs) });
const lirePdf = async (contenu: Uint8Array) => (await motsDuPdf(await getDocument({ data: new Uint8Array(contenu), useSystemFonts: true }).promise)).map((m) => m.str).join(" ");

beforeEach(async () => {
  courriels = [];
  const pdf = await PDFDocument.create();
  pdf.addPage([595, 842]).drawText("Devis complet");
  const ligne = (id: string, client_email: string) => ({
    id, entreprise_id: "e1", numero: `D-${id.slice(0, 4)}`, client_prenom: "Léa", client_nom: "Roux", client_email, client_ville: "Lyon", travaux: "rénovationsalle  de bain", montant: 1640,
    date_envoi: addDays(aujourdhui(), -1), statut: "en_attente", date_reponse: null, consentement: true, desinscrit: false, desinscrit_tout: false,
  });
  base.tables = {
    entreprises: [{ id: "e1", proprietaire: "u1", nom: "Morel Plomberie", signataire: "Julien Morel", telephone: "", email_reponse: "julien@morel.example", couleur: "#14708a", logo_url: LOGO, envoi_auto: false }],
    devis: [ligne(CLIENT, "lea@exemple.fr"), { ...ligne(ESSAI, "julien@morel.example"), numero: "ESSAI-1" }],
    documents: [{ devis_id: ESSAI, nom: "devis.pdf", contenu: await pdf.saveAsBase64(), empreinte: "a1b2c3" }],
    relances: [], signatures: [], alertes: [],
  };
  vi.stubEnv("RESEND_API_KEY", "cle");
  vi.stubEnv("RESEND_FROM", "relances@echodevis.fr");
  vi.stubGlobal("fetch", async (_: string, init: RequestInit) => (courriels.push(JSON.parse(String(init.body))), new Response("{}")));
});

it("désinscription : le lien de l'e-mail mène à la confirmation, puis arrête tout et prévient l'artisan", async () => {
  expect((await relancer(CLIENT)).status).toBe(200);
  const url = lien(courriels[0].html, "Se désinscrire");
  expect(url).toBe(`https://echodevis.fr/api/desinscription?d=${CLIENT}`);
  expect(courriels[0].text).toContain(url);

  // Un antivirus qui ouvre le lien n'arrête rien.
  const ouverte = await desinscription.GET(new Request(url));
  expect([ouverte.status, await ouverte.text()]).toEqual([200, expect.stringMatching(/pour ce devis[\s\S]*Arrêter toutes les relances de Morel Plomberie/)]);
  expect(base.tables.devis[0].desinscrit).toBe(false);

  expect(await (await desinscription.POST(confirmer(url, { portee: "tout" }))).text()).toContain("Toutes les relances sont arrêtées");
  expect(base.tables.devis.map((d) => [d.desinscrit, d.desinscrit_tout])).toEqual([[true, true], [false, false]]);
  expect(courriels[1]).toMatchObject({ to: ["compte@exemple.fr"], subject: "Alerte : un client s'est désinscrit" });
  expect(base.tables.alertes).toMatchObject([{ devis_id: CLIENT, type: "desinscription", echec: null }]);

  // Le lendemain, la relance ne part plus.
  base.tables.relances = [];
  expect((await relancer(CLIENT)).status).toBe(409);
  expect(courriels).toHaveLength(2);
});

it("désinscription : un jeton faux ou coupé explique quoi faire, sans rien modifier", async () => {
  for (const [jeton, statut] of [["", 400], [CLIENT.slice(0, 20), 400], ["00000000-0000-4000-8000-000000000000", 404]] as const) {
    const r = await desinscription.GET(new Request(`https://echodevis.fr/api/desinscription?d=${jeton}`));
    const html = await r.text();
    expect(r.status).toBe(statut);
    expect(html).toContain("Ce lien n'est pas valide");
    expect(html).toContain("répondez à cet e-mail");
    expect(html).not.toMatch(/mailto:|yahoo/);
  }
  expect(base.tables.devis.some((d) => d.desinscrit)).toBe(false);
});

it("signature : liens et logo sur echodevis.fr, puis copie signée au client avec mention, date et empreinte", async () => {
  await relancer(ESSAI);
  const url = lien(courriels[0].html, "Lire et signer le devis");
  const page = await (await signature.GET(new Request(url))).text();
  for (const attendu of [LOGO, "Rénovation salle de bain", "aucun tracé à la main", "a1b2c3", "Bon pour accord"]) expect(page).toContain(attendu);

  const avant = await lirePdf(new Uint8Array(await (await signature.GET(new Request(`${url}&pdf=1`))).arrayBuffer()));
  const signee = await (await signature.POST(confirmer(url, { signataire: "léa roux", accord: "oui", empreinte: "a1b2c3" }))).text();
  for (const attendu of ["Bon pour accord", "Léa Roux", "22 décembre 2026 à 20:00", "a1b2c3"]) expect(signee).toContain(attendu);

  const [, alerte, copie] = courriels;
  expect(alerte).toMatchObject({ to: ["compte@exemple.fr"], subject: "Alerte : un devis est signé" });
  expect(copie).toMatchObject({ from: "Morel Plomberie <relances@echodevis.fr>", to: ["julien@morel.example"], text: expect.stringContaining("Rénovation salle de bain") });
  const texte = await lirePdf(Buffer.from(copie.attachments![0].content, "base64"));
  expect(texte).toContain("Devis complet");
  expect(texte).toContain("Bon pour accord. Signé par Léa Roux le 22 décembre 2026 à 20:00");
  expect(texte).toContain("Devis ESSAI-1. Signature électronique simple. Essai, sans valeur.");
  expect(texte).toContain("Empreinte SHA-256 du PDF d'origine : a1b2c3");
  // Le PDF d'origine, avant signature ou demandé après, ne porte aucune mention.
  const original = await lirePdf(new Uint8Array(await (await signature.GET(new Request(`${url}&pdf=1&original=1`))).arrayBuffer()));
  expect([avant, original]).toEqual(["Devis complet", "Devis complet"]);
  // La page de confirmation mène au même document que la copie du client.
  expect(signee).toContain(`href="/api/signature?d=${ESSAI}&amp;pdf=1"`);
  expect(await lirePdf(new Uint8Array(await (await signature.GET(new Request(`${url}&pdf=1`))).arrayBuffer()))).toBe(texte);

  // Relance, alerte et copie : chaque lien et chaque image, sans exception.
  for (const c of courriels) {
    const adresses = [...(c.html + c.text).matchAll(/https?:\/\/[^\s"<]+/g)].map((m) => m[0]);
    expect(adresses.length).toBeGreaterThan(0);
    expect(adresses.filter((a) => !a.startsWith("https://echodevis.fr/"))).toEqual([]);
    expect(c.html).toContain(`<img src="${LOGO}"`);
    expect(JSON.stringify(c)).not.toContain("vercel.app");
  }
  expect((await relancer(ESSAI)).status).toBe(409);
  expect(versDevis(base.tables.devis[1] as any).travaux).toBe("Rénovation salle de bain");
});
