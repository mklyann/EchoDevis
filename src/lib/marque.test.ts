import { expect, it } from "vitest";
import { courrielHtml, pageArret } from "./marque.js";

const marque = { nom: "<b>Morel</b> & Fils", couleur: "red;} body{display:none", logoUrl: "javascript:alert(1)" };

it("neutralise le HTML, la couleur et le logo saisis par l'entreprise", () => {
  for (const html of [courrielHtml(marque, "Bonjour <i>", "x"), pageArret(marque, { etape: "confirmer", numero: "<u>" })]) {
    expect(html).toContain("&lt;b&gt;Morel&lt;/b&gt; &amp; Fils");
    expect(html).not.toMatch(/<b>|<i>|<u>|display:none|javascript:/);
  }
});

it("met un lien cliquable dans l'e-mail et ne cite jamais ÉchoDevis au client", () => {
  const lien = "https://exemple.fr/api/desinscription?d=1";
  const mail = courrielHtml({ nom: "Morel", couleur: "#14708a" }, `Bonjour,\n\nNe plus recevoir : ${lien}`, lien);
  expect(mail).toContain(`<a href="${lien}"`);
  expect(mail).toContain(">Se désinscrire</a>");
  expect(mail.split(lien)).toHaveLength(2);
  for (const etape of ["confirmer", "devis", "tout"] as const) {
    expect(mail + pageArret({ nom: "Morel", couleur: "#14708a" }, { etape, numero: "D-1" })).not.toMatch(/[ÉE]choDevis/i);
  }
});
