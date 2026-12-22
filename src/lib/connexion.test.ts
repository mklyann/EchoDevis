import { expect, it } from "vitest";
import { emailValide, erreurConnexion, lireDemande } from "./connexion.js";

it("annonce l'attente réelle, la nôtre comme celle de Supabase", () => {
  expect(erreurConnexion({ code: "trop_de_demandes", status: 429, attente: 120 })).toEqual({ texte: "Trop de demandes. Réessayez dans 2 minutes.", attente: 120 });
  const message = "For security purposes, you can only request this after 43 seconds.";
  expect(erreurConnexion({ code: "over_email_send_rate_limit", status: 429, message }).texte).toBe("Trop de demandes. Réessayez dans 43 secondes.");
});

it("ne montre jamais le message anglais d'origine", () => {
  for (const code of ["over_email_send_rate_limit", "over_request_rate_limit", "otp_expired", "email_address_invalid", "email_address_not_authorized", "inconnu", undefined]) {
    for (const status of [0, 400, 429, 500]) expect(erreurConnexion({ code, status, message: "Email rate limit exceeded" }).texte).not.toMatch(/exceeded|limit /);
  }
});

it("retrouve la demande en cours et ignore une valeur illisible", () => {
  const demande = { email: "a@b.fr", expire: 5, chiffres: 8 };
  expect(lireDemande(JSON.stringify(demande))).toEqual(demande);
  for (const v of [null, "", "null", "{}", "abc"]) expect(lireDemande(v)).toBeNull();
  expect(["a@b.fr", "a@b", "a b@c.fr", ""].map(emailValide)).toEqual([true, false, false, false]);
});
