import { Devis, STATUTS } from "./types";

const KEY = "relance-devis:v1";

export function chargerDevis(): Devis[] | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data.filter(estDevis) : null;
  } catch {
    return null;
  }
}

export function enregistrerDevis(list: Devis[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    return;
  }
}

function estDevis(v: unknown): v is Devis {
  const d = v as Devis;
  return (
    typeof d === "object" &&
    d !== null &&
    typeof d.id === "string" &&
    typeof d.dateEnvoi === "string" &&
    typeof d.montant === "number" &&
    Array.isArray(d.relances) &&
    STATUTS.includes(d.statut)
  );
}
