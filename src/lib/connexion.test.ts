import { expect, it } from "vitest";
import { erreurConnexion } from "./connexion.js";

it("donne l'attente annoncée par Supabase, en français", () => {
  const e = (s: number) => erreurConnexion({ code: "over_email_send_rate_limit", status: 429, message: `For security purposes, you can only request this after ${s} seconds.` });
  expect(e(43)).toEqual({ texte: "Trop de demandes. Réessayez dans 43 s, ou utilisez le dernier code reçu.", attente: 43 });
  expect(e(130).texte).toContain("dans 3 min");
});

it("ne montre jamais le message anglais d'origine", () => {
  for (const code of ["over_email_send_rate_limit", "over_request_rate_limit", "otp_expired", "email_address_invalid", "email_address_not_authorized", "inconnu", undefined]) {
    for (const status of [0, 400, 429, 500]) expect(erreurConnexion({ code, status, message: "Email rate limit exceeded" }).texte).not.toMatch(/exceeded|limit /);
  }
});
