// Le paiement n'existe que si ces deux variables sont posées : sans elles, rien n'est proposé ni facturé.
export const paiementOuvert = () => Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE);

export async function stripe<T>(method: "GET" | "POST" | "DELETE", chemin: string, champs: Record<string, string> = {}, cleUnique?: string): Promise<T> {
  const corps = new URLSearchParams(champs).toString();
  const res = await fetch(`https://api.stripe.com/v1/${chemin}${method === "GET" && corps ? `?${corps}` : ""}`, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
      "Content-Type": "application/x-www-form-urlencoded",
      "Stripe-Version": "2025-03-31.basil",
      ...(cleUnique && { "Idempotency-Key": cleUnique }),
    },
    body: method === "POST" ? corps : undefined,
  });
  if (!res.ok) throw new Error(`Stripe ${res.status} sur ${chemin.split("/")[0]}`);
  return res.json() as Promise<T>;
}
