import { Devis } from "./types.js";
import { daysBetween } from "./dates.js";

const repondu = (d: Devis) => d.statut === "accepte" || d.statut === "refuse";

export function relancesAvantReponse(d: Devis) {
  return d.relances.filter((r) => !d.dateReponse || r.date <= d.dateReponse).length;
}

export function statistiques(list: Devis[]) {
  const reponses = list.filter(repondu);
  const acceptes = list.filter((d) => d.statut === "accepte");
  const enAttente = list.filter((d) => d.statut === "en_attente");
  const apresRelance = reponses.filter((d) => relancesAvantReponse(d) > 0);
  const signesApresRelance = apresRelance.filter((d) => d.statut === "accepte");
  const delais = reponses.map((d) => daysBetween(d.dateEnvoi, d.dateReponse!));

  const parRelance = [0, 1, 2, 3].map((n) => ({
    relances: n,
    reponses: reponses.filter((d) => relancesAvantReponse(d) === n).length,
  }));

  const mois = new Map<string, { envoyes: number; reponses: number }>();
  for (const d of list) {
    const m = mois.get(d.dateEnvoi.slice(0, 7)) ?? { envoyes: 0, reponses: 0 };
    m.envoyes++;
    if (repondu(d)) m.reponses++;
    mois.set(d.dateEnvoi.slice(0, 7), m);
  }

  return {
    total: list.length,
    relances: list.filter((d) => d.relances.length > 0).length,
    reponsesApresRelance: apresRelance.length,
    signesApresRelance: signesApresRelance.length,
    montantApresRelance: signesApresRelance.reduce((s, d) => s + d.montant, 0),
    tauxReponse: list.length ? reponses.length / list.length : 0,
    tauxSignature: list.length ? acceptes.length / list.length : 0,
    partApresRelance: reponses.length ? apresRelance.length / reponses.length : 0,
    delaiMoyen: delais.length ? delais.reduce((a, b) => a + b, 0) / delais.length : 0,
    montantSigne: acceptes.reduce((s, d) => s + d.montant, 0),
    montantEnAttente: enAttente.reduce((s, d) => s + d.montant, 0),
    enAttente: enAttente.length,
    parRelance,
    parMois: [...mois.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([m, v]) => ({ mois: `${m}-01`, ...v })),
  };
}
