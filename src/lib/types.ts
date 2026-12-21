export const STATUTS = ["en_attente", "accepte", "refuse", "perdu"] as const;
export type Statut = (typeof STATUTS)[number];

export const STATUT_LABELS: Record<Statut, string> = {
  en_attente: "En attente",
  accepte: "Accepté",
  refuse: "Refusé",
  perdu: "Sans suite",
};

export type Client = {
  nom: string;
  prenom: string;
  email: string;
  ville: string;
};

export type Relance = {
  date: string;
  objet: string;
  texte: string;
};

export type Devis = {
  id: string;
  numero: string;
  client: Client;
  travaux: string;
  montant: number;
  dateEnvoi: string;
  statut: Statut;
  dateReponse?: string;
  relances: Relance[];
  consentement?: boolean;
  desinscrit?: boolean;
};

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
