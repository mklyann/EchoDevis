import { useEffect, useState } from "react";
import { Brouillons, Devis, Reglages, Relance, STATUTS, Statut, aRepondu } from "./lib/types";
import { genererDemo } from "./lib/demo";
import { todayIso } from "./lib/dates";
import { estDemo } from "./lib/modeles";
import { cleClient } from "./lib/relances";
import { estModifie } from "./lib/redaction";
import type { Envoi, Message } from "./App";

// v3 : la démo n'est gardée que si elle a changé. La v2 l'était dès l'ouverture.
const KEY = "relance-devis:v3";

const maintenant = () => new Date().toISOString();
const marquerDemo = (d: Devis): Devis => (estDemo(d.id) ? d : { ...d, id: `demo-${d.id}` });

export function charger(): { devis: Devis[]; brouillons: Brouillons } | null {
  try {
    // Une démo commencée un autre jour repart à zéro : ses relances en retard fausseraient les chiffres.
    const { jour, devis, brouillons = {} } = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (jour !== todayIso() || !Array.isArray(devis)) return null;
    return { devis: devis.filter((d) => typeof d?.id === "string" && Array.isArray(d.relances) && STATUTS.includes(d.statut)).map(marquerDemo), brouillons };
  } catch {
    return null;
  }
}

// Une démo intacte n'est pas gardée : ce qui est gardé vient toujours d'un changement du visiteur.
export function garder(devis: Devis[], messages: Brouillons) {
  const brouillons = Object.fromEntries(Object.entries(messages).filter(([, b]) => b && estModifie(b)));
  if (!Object.keys(brouillons).length && JSON.stringify(devis) === JSON.stringify(genererDemo(todayIso()))) localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, JSON.stringify({ jour: todayIso(), devis, brouillons }));
}

export function useDevis() {
  // Des changements faits plus tôt sont encore là : la démo le signale.
  const [reprise, setReprise] = useState(() => charger() !== null);
  const [devis, setDevis] = useState<Devis[]>(() => charger()?.devis ?? genererDemo(todayIso()));
  const [brouillons, setBrouillons] = useState<Brouillons>(() => charger()?.brouillons ?? {});

  useEffect(() => garder(devis, brouillons), [devis, brouillons]);

  // Une désinscription faite dans un autre onglet se voit tout de suite ici.
  useEffect(() => {
    const relire = (e: StorageEvent) => {
      if (e.key !== KEY) return;
      const garde = charger();
      setDevis(garde?.devis ?? genererDemo(todayIso()));
      // Un message modifié ici mais absent de ce qui est gardé vient d'être envoyé dans l'autre onglet.
      setBrouillons((ici) => (garde ? { ...Object.fromEntries(Object.entries(ici).filter(([, b]) => !b || !estModifie(b))), ...garde.brouillons } : {}));
      if (!garde) setReprise(false);
    };
    addEventListener("storage", relire);
    return () => removeEventListener("storage", relire);
  }, []);

  const modifier = (id: string, f: (d: Devis) => Devis) => setDevis((list) => list.map((d) => (d.id === id ? f(d) : d)));

  return {
    devis,
    brouillons,
    setBrouillons,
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
      setBrouillons({});
      setReprise(false);
    },
  };
}
