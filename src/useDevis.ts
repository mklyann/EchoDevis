import { useEffect, useState } from "react";
import { Devis, Reglages, Relance, STATUTS, Statut, aRepondu } from "./lib/types";
import { genererDemo } from "./lib/demo";
import { todayIso } from "./lib/dates";
import { estDemo } from "./lib/modeles";
import { cleClient } from "./lib/relances";

const KEY = "relance-devis:v1";

const marquerDemo = (d: Devis): Devis => (estDemo(d.id) ? d : { ...d, id: `demo-${d.id}` });

function charger(): Devis[] | null {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (!Array.isArray(data)) return null;
    return data.filter((d) => typeof d?.id === "string" && Array.isArray(d.relances) && STATUTS.includes(d.statut)).map(marquerDemo);
  } catch {
    return null;
  }
}

export function useDevis() {
  const [devis, setDevis] = useState<Devis[]>(() => charger() ?? genererDemo(todayIso()));

  useEffect(() => localStorage.setItem(KEY, JSON.stringify(devis)), [devis]);

  // Une désinscription faite dans un autre onglet se voit tout de suite ici.
  useEffect(() => {
    const relire = (e: StorageEvent) => e.key === KEY && setDevis((list) => charger() ?? list);
    addEventListener("storage", relire);
    return () => removeEventListener("storage", relire);
  }, []);

  const modifier = (id: string, f: (d: Devis) => Devis) => setDevis((list) => list.map((d) => (d.id === id ? f(d) : d)));

  return {
    devis,
    ajouter: (devis: Devis[]) => setDevis((list) => [...devis.map(marquerDemo), ...list]),
    relancer: (id: string, relance: Relance) => modifier(id, (d) => ({ ...d, relances: [...d.relances, relance] })),
    annulerRelance: (id: string, date: string) => modifier(id, (d) => ({ ...d, relances: d.relances.filter((r) => r.date !== date) })),
    changerStatut: (id: string, statut: Statut, dateReponse = aRepondu(statut) ? todayIso() : undefined) =>
      modifier(id, (d) => ({ ...d, statut, dateReponse, arreteLe: todayIso() })),
    regler: (id: string, reglages: Reglages) => modifier(id, (d) => ({ ...d, ...reglages, arreteLe: todayIso() })),
    supprimer: (id: string) => setDevis((list) => list.filter((d) => d.id !== id)),
    desinscrire: (id: string, tout: boolean) =>
      setDevis((list) => {
        const vise = list.find((d) => d.id === id);
        return list.map((d) =>
          tout && vise && cleClient(d) === cleClient(vise)
            ? { ...d, desinscrit: true, desinscritTout: true, arreteLe: todayIso() }
            : d.id === id
              ? { ...d, desinscrit: true, arreteLe: todayIso() }
              : d,
        );
      }),
    reinitialiser: () => setDevis(genererDemo(todayIso())),
  };
}
