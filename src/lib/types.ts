export const STATUTS = ["en_attente", "repondu", "accepte", "refuse", "perdu"] as const;
export type Statut = (typeof STATUTS)[number];

export const STATUT_LABELS: Record<Statut, string> = {
  en_attente: "En attente",
  repondu: "A répondu",
  accepte: "Accepté",
  refuse: "Refusé",
  perdu: "Sans suite",
};

// Statuts où le client a donné une réponse, quelle qu'elle soit.
export const aRepondu = (s: Statut) => s === "repondu" || s === "accepte" || s === "refuse";

export type Relance = {
  date: string;
  objet: string;
  texte: string;
  // Envoyée par le serveur : sans validation (envoi_auto) ou après validation par l'artisan (validee). Sinon, depuis sa messagerie.
  envoi_auto?: boolean;
  validee?: boolean;
  // Heure exacte, posée par la base.
  note_le?: string | null;
};

export type Devis = {
  id: string;
  numero: string;
  client: { nom: string; prenom: string; email: string; ville: string };
  travaux: string;
  montant: number;
  dateEnvoi: string;
  statut: Statut;
  dateReponse?: string;
  relances: Relance[];
  consentement?: boolean;
  desinscrit?: boolean;
  desinscritTout?: boolean;
  desinscritA?: string;
  nePasRelancer?: boolean;
  // Dernier changement qui arrête ou reprend les relances, et dernier envoi automatique qui a échoué.
  arreteLe?: string;
  arreteA?: string;
  echecLe?: string;
  echecA?: string;
  echecRaison?: string;
  // Supprimé par l'artisan : ne reste que dans le journal.
  supprimeLe?: string;
  supprimeA?: string;
  creeA?: string;
  // Nom du PDF joint, et preuve de la signature en ligne.
  document?: string;
  signature?: Signature;
  alertes?: AlerteEnvoyee[];
  // Le client peut signer en ligne : la relance contient alors le lien.
  signable?: boolean;
  // Sinon, pourquoi la relance ne le contient pas.
  sansSignature?: string;
};

export type Signature = { signataire: string; signeLe: string; ip: string; empreinte: string };

export type TypeAlerte = "desinscription" | "echec" | "signature";
// E-mail d'alerte à l'artisan. echec : pourquoi il n'est pas parti.
export type AlerteEnvoyee = { type: TypeAlerte | "test"; date: string; echec: string | null };

export type Reglages = Partial<Pick<Devis, "consentement" | "nePasRelancer">>;

export type Artisan = {
  entreprise: string;
  signataire: string;
  telephone: string;
};

export type Brouillon = {
  objet: string;
  texte: string;
  source: "claude" | "modele";
};

// Un message ouvert dans la file. modele : le texte proposé, pour savoir s'il a été changé et pouvoir y revenir.
export type BrouillonOuvert = Brouillon & { modele: Pick<Brouillon, "objet" | "texte">; ferme: boolean };
// Une entrée par relance. null : rédaction en cours.
export type Brouillons = Record<string, BrouillonOuvert | null>;
