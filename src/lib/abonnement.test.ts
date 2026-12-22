import { expect, it } from "vitest";
import { AbonnementStripe, resumer } from "./abonnement.js";

const fin = Date.UTC(2027, 0, 22) / 1000;
const abo = (over: Partial<AbonnementStripe>): AbonnementStripe => ({
  id: "sub_1",
  status: "active",
  cancel_at_period_end: false,
  cancel_at: null,
  items: { data: [{ current_period_end: fin }] },
  ...over,
});

it("résume l'abonnement en cours et ignore les anciens", () => {
  expect(resumer([])).toEqual({ ouvert: true, statut: "aucun" });
  expect(resumer([abo({ status: "canceled" }), abo({ status: "incomplete_expired" })])).toMatchObject({ statut: "aucun" });
  expect(resumer([abo({ status: "canceled" }), abo({})])).toEqual({ ouvert: true, statut: "actif", resilie: false, echeance: "2027-01-22" });
  expect(resumer([abo({ cancel_at_period_end: true, cancel_at: fin })])).toMatchObject({ statut: "actif", resilie: true });
  expect(resumer([abo({ status: "past_due" })])).toMatchObject({ statut: "impaye" });
});
