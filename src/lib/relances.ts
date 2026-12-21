import { Devis } from "./types.js";
import { addDays, daysBetween } from "./dates.js";

// Jours après l'envoi du devis où partent la 1re, la 2e et la dernière relance.
export const CALENDRIER = [1, 3, 7];
export const CLOTURE_APRES = 14;

export type Action =
  | { type: "relance"; numero: number; prevue: string; retard: number }
  | { type: "cloture"; jours: number };

export function prochaineAction(devis: Devis, today: string): Action | null {
  if (devis.statut !== "en_attente" || devis.desinscrit || devis.consentement === false) return null;

  const faites = devis.relances.length;
  if (faites < CALENDRIER.length) {
    const prevue = addDays(devis.dateEnvoi, CALENDRIER[faites]);
    const retard = daysBetween(prevue, today);
    return retard >= 0 ? { type: "relance", numero: faites + 1, prevue, retard } : null;
  }

  const jours = daysBetween(devis.dateEnvoi, today);
  return jours >= CLOTURE_APRES ? { type: "cloture", jours } : null;
}

export function aTraiter(list: Devis[], today: string) {
  return list
    .map((devis) => ({ devis, action: prochaineAction(devis, today) }))
    .filter((x): x is { devis: Devis; action: Action } => x.action !== null)
    .sort((a, b) => a.devis.dateEnvoi.localeCompare(b.devis.dateEnvoi));
}
