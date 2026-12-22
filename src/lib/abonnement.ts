export type Abonnement = { ouvert: false } | { ouvert: true; statut: "aucun" | "actif" | "impaye"; resilie?: boolean; echeance?: string };

// Ce que l'on garde d'un abonnement renvoyé par Stripe.
export type AbonnementStripe = {
  id: string;
  status: string;
  cancel_at_period_end: boolean;
  cancel_at: number | null;
  items: { data: { current_period_end: number }[] };
};

// Le seul abonnement qui compte : ni résilié pour de bon, ni jamais payé.
export const enCours = (liste: AbonnementStripe[]) => liste.find((a) => ["active", "trialing", "past_due", "unpaid"].includes(a.status));

export function resumer(liste: AbonnementStripe[]): Abonnement {
  const a = enCours(liste);
  if (!a) return { ouvert: true, statut: "aucun" };
  const fin = a.cancel_at ?? a.items.data[0].current_period_end;
  return {
    ouvert: true,
    statut: a.status === "active" || a.status === "trialing" ? "actif" : "impaye",
    resilie: a.cancel_at_period_end || a.cancel_at !== null,
    echeance: new Date(fin * 1000).toISOString().slice(0, 10),
  };
}
