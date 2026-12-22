type Erreur = { code?: string; message?: string; status?: number };

const secondes = (message = "") => Number(message.match(/after (\d+) second/)?.[1] ?? 0);

export const formatAttente = (s: number) => (s < 60 ? `${s} s` : `${Math.ceil(s / 60)} min`);

// Traduit une erreur de connexion Supabase : ce qui se passe, quoi faire, et combien de secondes attendre si c'est une limite.
export function erreurConnexion({ code, message, status }: Erreur): { texte: string; attente: number } {
  const attente = secondes(message);
  if (attente) return { texte: `Trop de demandes. Réessayez dans ${formatAttente(attente)}, ou utilisez le dernier code reçu.`, attente };
  switch (code) {
    // Quota horaire du projet : Supabase ne dit pas quand il se libère.
    case "over_email_send_rate_limit":
      return { texte: "Trop d'e-mails de connexion envoyés. Réessayez dans 60 minutes au plus, ou utilisez le dernier code reçu.", attente: 0 };
    // Fenêtre de cinq minutes par adresse IP.
    case "over_request_rate_limit":
      return { texte: "Trop de demandes. Réessayez dans 5 minutes.", attente: 300 };
    case "otp_expired":
      return { texte: "Ce code ou ce lien est incorrect ou n'est plus valable. Vérifiez le code, ou demandez-en un nouveau.", attente: 0 };
    case "email_address_invalid":
    case "validation_failed":
      return { texte: "Cette adresse e-mail n'est pas acceptée. Vérifiez-la, ou essayez-en une autre.", attente: 0 };
    case "email_address_not_authorized":
    case "signup_disabled":
    case "otp_disabled":
      return { texte: "Cette adresse n'a pas encore accès au test. Demandez un accès avec le lien ci-dessous.", attente: 0 };
  }
  if (status === 429) return { texte: "Trop de demandes. Réessayez dans 5 minutes.", attente: 300 };
  if (!status) return { texte: "Le service ne répond pas. Vérifiez votre connexion internet, puis réessayez.", attente: 0 };
  return { texte: "La connexion n'a pas abouti. Réessayez dans quelques minutes, ou écrivez-nous.", attente: 0 };
}
