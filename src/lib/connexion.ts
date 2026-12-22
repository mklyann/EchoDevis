// Attente entre deux demandes après les 3 premières de l'heure, la même pour la connexion et les essais (fonction SQL demander_connexion).
export const ATTENTE_ESSAIS = 5;

type Erreur = { code?: string; message?: string; status?: number; attente?: number };

export const emailValide = (email: string) => /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) && email.length <= 254;

// Durée réglée dans Supabase : Authentication, fournisseur Email, « Email OTP expiration ».
export const VALIDITE_MINUTES = 60;

export const LIEN_PERIME = "Ce lien a expiré ou a déjà été utilisé. Demandez un nouvel e-mail de connexion.";

export const CODE_PERIME = "Ce code a expiré. Demandez un nouvel e-mail de connexion.";

// Dernier e-mail demandé, gardé dans le navigateur : le code reste utilisable si on quitte la page.
export type Demande = { email: string; expire: number; chiffres: number };

export function lireDemande(json: string | null): Demande | null {
  try {
    const d = JSON.parse(json ?? "");
    return typeof d.email === "string" && d.chiffres > 0 ? d : null;
  } catch {
    return null;
  }
}

export const formatAttente = (s: number) => (s < 60 ? `${s} seconde${s > 1 ? "s" : ""}` : `${Math.ceil(s / 60)} minute${s > 60 ? "s" : ""}`);

// Traduit une erreur de connexion : ce qui se passe, quoi faire, et combien de secondes attendre si c'est une limite.
export function erreurConnexion({ code, message = "", status, attente = Number(message.match(/after (\d+) second/)?.[1] ?? 0) }: Erreur) {
  if (attente) return { texte: `Trop de demandes. Réessayez dans ${formatAttente(attente)}.`, attente };
  const dire = (texte: string, attente = 0) => ({ texte, attente });
  switch (code) {
    // Limite horaire de l'envoi de secours : Supabase ne dit pas quand elle se libère.
    case "over_email_send_rate_limit":
      return dire("Trop d'e-mails de connexion envoyés. Réessayez dans 60 minutes au plus.");
    case "over_request_rate_limit":
      return dire(`Trop d'essais. Réessayez dans ${ATTENTE_ESSAIS} minutes.`, ATTENTE_ESSAIS * 60);
    case "otp_expired":
      return dire("Ce code ne correspond pas. Vérifiez ses chiffres dans le dernier e-mail reçu, ou demandez un nouvel e-mail.");
    case "email_address_invalid":
    case "validation_failed":
      return dire("Cette adresse e-mail n'est pas valable. Vérifiez qu'elle ressemble à nom@exemple.fr, sans espace ni faute de frappe.");
    case "envoi_impossible":
      return dire("L'e-mail n'a pas pu être envoyé à cette adresse. Vérifiez-la, ou écrivez-nous pour obtenir un accès.");
    case "email_address_not_authorized":
    case "signup_disabled":
    case "otp_disabled":
      return dire("Cette adresse n'a pas encore accès au test. Demandez un accès avec le lien ci-dessous.");
  }
  if (status === 429) return dire(`Trop d'essais. Réessayez dans ${ATTENTE_ESSAIS} minutes.`, ATTENTE_ESSAIS * 60);
  if (!status) return dire("Le service ne répond pas. Vérifiez votre connexion internet, puis réessayez.");
  return dire("La connexion n'a pas abouti. Réessayez dans quelques minutes, ou écrivez-nous.");
}
