import { travauxPropre } from "./format.js";
import { Devis, Relance, Statut, TypeAlerte } from "./types.js";

export const ERREUR_BASE = "L'opération n'a pas abouti. Vérifiez votre connexion internet, puis réessayez.";

// Lignes telles que Supabase les renvoie (voir supabase/schema.sql).
export type LigneDevis = {
  id: string;
  numero: string;
  client_prenom: string;
  client_nom: string;
  client_email: string;
  client_ville: string;
  travaux: string;
  montant: number;
  date_envoi: string;
  statut: Statut;
  date_reponse: string | null;
  consentement: boolean;
  desinscrit: boolean;
  desinscrit_tout?: boolean;
  desinscrit_a?: string | null;
  ne_pas_relancer?: boolean;
  arrete_le?: string | null;
  arrete_a?: string | null;
  echec_le?: string | null;
  echec_a?: string | null;
  echec_raison?: string | null;
  supprime_le?: string | null;
  supprime_a?: string | null;
  created_at?: string;
  relances?: Relance[];
};
export type Entreprise = {
  id: string;
  proprietaire: string;
  nom: string;
  signataire: string;
  telephone: string;
  email_reponse: string;
  couleur: string;
  logo_url: string | null;
  envoi_auto: boolean;
} & Partial<Record<`alerte_${TypeAlerte}`, boolean>>;

export function versDevis(l: LigneDevis): Devis {
  return {
    id: l.id,
    numero: l.numero,
    client: { prenom: l.client_prenom, nom: l.client_nom, email: l.client_email, ville: l.client_ville },
    travaux: travauxPropre(l.travaux),
    montant: Number(l.montant),
    dateEnvoi: l.date_envoi,
    statut: l.statut,
    dateReponse: l.date_reponse ?? undefined,
    consentement: l.consentement,
    desinscrit: l.desinscrit,
    desinscritTout: l.desinscrit_tout,
    desinscritA: l.desinscrit_a ?? undefined,
    nePasRelancer: l.ne_pas_relancer,
    arreteLe: l.arrete_le ?? undefined,
    arreteA: l.arrete_a ?? undefined,
    echecLe: l.echec_le ?? undefined,
    echecA: l.echec_a ?? undefined,
    echecRaison: l.echec_raison ?? undefined,
    supprimeLe: l.supprime_le ?? undefined,
    supprimeA: l.supprime_a ?? undefined,
    creeA: l.created_at,
    relances: [...(l.relances ?? [])].sort((a, b) => a.date.localeCompare(b.date)),
  };
}

export function versLigne(d: Devis, entrepriseId: string) {
  return {
    id: d.id,
    entreprise_id: entrepriseId,
    numero: d.numero,
    client_prenom: d.client.prenom,
    client_nom: d.client.nom,
    client_email: d.client.email,
    client_ville: d.client.ville,
    travaux: d.travaux,
    montant: d.montant,
    date_envoi: d.dateEnvoi,
    consentement: d.consentement ?? false,
  };
}
