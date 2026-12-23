import { useEffect, useState } from "react";
import { Devis, Reglages, Relance, STATUTS, Statut, aRepondu } from "./lib/types";
import { genererDemo } from "./lib/demo";
import { todayIso } from "./lib/dates";
import { estDemo } from "./lib/modeles";
import { cleClient } from "./lib/relances";
import type { Envoi, Message } from "./App";

const KEY = "relance-devis:v2";

const maintenant = () => new Date().toISOString();
const marquerDemo = (d: Devis): Devis => (estDemo(d.id) ? d : { ...d, id: `demo-${d.id}` });

function charger(): Devis[] | null {
  try {
    // Une démo commencée un autre jour repart à zéro : ses relances en retard fausseraient les chiffres.
    const { jour, devis } = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (jour !== todayIso() || !Array.isArray(devis)) return null;
    return devis.filter((d) => typeof d?.id === "string" && Array.isArray(d.relances) && STATUTS.includes(d.statut)).map(marquerDemo);
  } catch {
    return null;
  }
}

export function useDevis() {
  const [devis, setDevis] = useState<Devis[]>(() => charger() ?? genererDemo(todayIso()));
  // Des changements faits plus tôt sont encore là : la démo le signale.
  const [reprise, setReprise] = useState(() => JSON.stringify(devis) !== JSON.stringify(genererDemo(todayIso())));

  useEffect(() => localStorage.setItem(KEY, JSON.stringify({ jour: todayIso(), devis })), [devis]);

  // Une désinscription faite dans un autre onglet se voit tout de suite ici.
  useEffect(() => {
    const relire = (e: StorageEvent) => e.key === KEY && setDevis((list) => charger() ?? list);
    addEventListener("storage", relire);
    return () => removeEventListener("storage", relire);
  }, []);

  const modifier = (id: string, f: (d: Devis) => Devis) => setDevis((list) => list.map((d) => (d.id === id ? f(d) : d)));

  return {
    devis,
    reprise,
    ajouter: (devis: Devis[]) => setDevis((list) => [...devis.map(marquerDemo), ...list]),
    envoiAuto: false,
    // Rien ne part de la démo : la relance est seulement notée, comme le ferait le serveur.
    envoyer: async (id: string, message?: Message): Promise<Envoi> => {
      if (message) modifier(id, (d) => ({ ...d, relances: [...d.relances, { ...message, date: todayIso(), validee: true, note_le: maintenant() }] }));
      return { ok: true, texte: "relance validée. Dans la démo, aucun e-mail n'est envoyé." };
    },
    relancer: (id: string, relance: Relance) => modifier(id, (d) => ({ ...d, relances: [...d.relances, { ...relance, note_le: maintenant() }] })),
    annulerRelance: (id: string, date: string) => modifier(id, (d) => ({ ...d, relances: d.relances.filter((r) => r.date !== date) })),
    changerStatut: (id: string, statut: Statut, dateReponse = aRepondu(statut) ? todayIso() : undefined) =>
      modifier(id, (d) => ({ ...d, statut, dateReponse, arreteLe: todayIso(), arreteA: maintenant() })),
    regler: (id: string, reglages: Reglages) => modifier(id, (d) => ({ ...d, ...reglages, arreteLe: todayIso(), arreteA: maintenant() })),
    supprimer: (id: string) =>
      modifier(id, (d) => ({ ...d, supprimeLe: todayIso(), supprimeA: maintenant() })),
    desinscrire: (id: string, tout: boolean) =>
      setDevis((list) => {
        const vise = list.find((d) => d.id === id);
        return list.map((d) =>
          tout && vise && cleClient(d) === cleClient(vise)
            ? { ...d, desinscrit: true, desinscritTout: true, desinscritA: maintenant(), arreteLe: todayIso(), arreteA: maintenant() }
            : d.id === id
              ? { ...d, desinscrit: true, desinscritA: maintenant(), arreteLe: todayIso(), arreteA: maintenant() }
              : d,
        );
      }),
    reinitialiser: () => {
      setDevis(genererDemo(todayIso()));
      setReprise(false);
    },
  };
}
