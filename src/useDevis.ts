import { useEffect, useState } from "react";
import { Devis, Relance, STATUTS, Statut } from "./lib/types";
import { genererDemo } from "./lib/demo";
import { todayIso } from "./lib/dates";

const KEY = "relance-devis:v1";

function charger(): Devis[] | null {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return Array.isArray(data) ? data.filter((d) => typeof d?.id === "string" && Array.isArray(d.relances) && STATUTS.includes(d.statut)) : null;
  } catch {
    return null;
  }
}

export function useDevis() {
  const [devis, setDevis] = useState<Devis[]>(() => charger() ?? genererDemo(todayIso()));

  useEffect(() => localStorage.setItem(KEY, JSON.stringify(devis)), [devis]);

  const modifier = (id: string, f: (d: Devis) => Devis) => setDevis((list) => list.map((d) => (d.id === id ? f(d) : d)));

  return {
    devis,
    ajouter: (d: Devis) => setDevis((list) => [d, ...list]),
    relancer: (id: string, relance: Relance) => modifier(id, (d) => ({ ...d, relances: [...d.relances, relance] })),
    changerStatut: (id: string, statut: Statut) =>
      modifier(id, (d) => ({
        ...d,
        statut,
        dateReponse: statut === "accepte" || statut === "refuse" ? todayIso() : undefined,
      })),
    reinitialiser: () => setDevis(genererDemo(todayIso())),
  };
}
