import { useEffect, useState } from "react";
import { Devis, Relance, Statut } from "./lib/types";
import { chargerDevis, enregistrerDevis } from "./lib/storage";
import { genererDemo } from "./lib/demo";
import { todayIso } from "./lib/dates";

export function useDevis() {
  const [devis, setDevis] = useState<Devis[]>(() => chargerDevis() ?? genererDemo(todayIso()));

  useEffect(() => enregistrerDevis(devis), [devis]);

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
    supprimer: (id: string) => setDevis((list) => list.filter((d) => d.id !== id)),
    reinitialiser: () => setDevis(genererDemo(todayIso())),
  };
}
