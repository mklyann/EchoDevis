type Courriel = { nom: string; a: string; objet: string; texte: string; html: string; reponse?: string; pdf?: { nom: string; contenu: string } };

export async function envoyerCourriel({ nom, a, objet, texte, html, reponse, pdf }: Courriel) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: `${nom} <${process.env.RESEND_FROM}>`, to: [a], reply_to: reponse, subject: objet, text: texte, html, attachments: pdf && [{ filename: pdf.nom, content: pdf.contenu }] }),
  });
  if (!res.ok) throw Object.assign(new Error(`Resend ${res.status} : ${(await res.text()).slice(0, 300)}`), { status: res.status });
}

// Pour le journal de l'artisan : pourquoi l'e-mail n'est pas parti. Le détail technique reste dans les journaux du serveur.
export function raisonEchec(erreur: unknown) {
  switch ((erreur as { status?: number }).status) {
    case 401:
    case 403:
      return "L'adresse d'envoi n'est pas encore validée pour écrire à ce destinataire.";
    case 422:
      return "Le service d'envoi refuse cette adresse e-mail. Vérifiez-la.";
    case 429:
      return "Le service d'envoi a atteint sa limite du moment.";
  }
  return "Le service d'envoi ne répond pas.";
}
