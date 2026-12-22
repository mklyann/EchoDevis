type Courriel = { nom: string; a: string; objet: string; texte: string; html: string; reponse?: string };

export async function envoyerCourriel({ nom, a, objet, texte, html, reponse }: Courriel) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: `${nom} <${process.env.RESEND_FROM}>`, to: [a], reply_to: reponse, subject: objet, text: texte, html }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status} : ${(await res.text()).slice(0, 300)}`);
}
