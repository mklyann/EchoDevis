import { Devis, STATUT_LABELS, aRepondu } from "./types.js";
import { nomClient } from "./format.js";
import { CALENDRIER, cleClient, clientsDesinscrits } from "./relances.js";

export type Entree = { cle: string; type: "envoi" | "echec" | "arret"; date?: string; tri: string; titre: string; detail: string; mode?: "automatique" | "manuelle"; devis: Devis };

// Pourquoi plus rien ne part pour ce devis, hors réponse du client.
export function arret(d: Devis, desinscrits: Set<string>) {
  if (desinscrits.has(cleClient(d))) return "Client désinscrit : plus aucune relance";
  if (d.desinscrit) return "Client désinscrit : plus de relance pour ce devis";
  if (d.consentement === false) return "Pas d'accord : jamais relancé";
  if (d.nePasRelancer) return "Relances arrêtées par vous";
  return "";
}

// Un devis déjà relancé ou refusé par le client garde sa trace après suppression : c'est la preuve de ce qui a été envoyé, et de son refus.
export const aUnHistorique = (d: Devis) => d.relances.length > 0 || !!d.desinscrit || !!d.echecLe;

// Tout ce qui est parti, n'a pas pu partir ou ne partira plus, du plus récent au plus ancien.
export function journal(list: Devis[]): Entree[] {
  const desinscrits = clientsDesinscrits(list);
  return list
    .flatMap((devis) => {
      const { id, statut, relances, dateReponse, arreteLe, echecLe, echecRaison, supprimeLe, dateEnvoi } = devis;
      const entrees: Entree[] = relances.map((r, i) => ({
        mode: r.envoi_auto ? "automatique" : "manuelle",
        cle: `${id}-${r.date}`,
        type: "envoi",
        date: r.date,
        tri: `${r.date} 1`,
        titre: `Relance ${i + 1} sur ${CALENDRIER.length} envoyée (${r.envoi_auto ? "automatique" : "manuelle"})`,
        detail: r.envoi_auto ? "Envoyée par ÉchoDevis" : r.validee ? "Validée par vous, envoyée par ÉchoDevis" : "Depuis votre messagerie",
        devis,
      }));
      if (echecLe)
        entrees.push({
          cle: `${id}-echec`,
          type: "echec",
          date: echecLe,
          tri: `${echecLe} 2`,
          titre: "Relance non partie",
          detail: `${echecRaison ?? "L'envoi a échoué."} Le client n'a rien reçu, la relance reste à faire.`,
          devis,
        });
      const raison = aRepondu(statut)
        ? `Le client a répondu${statut === "repondu" ? "" : `, devis ${STATUT_LABELS[statut].toLowerCase()}`}`
        : statut === "perdu"
          ? "Devis classé sans suite"
          : arret(devis, desinscrits) || (supprimeLe ? "Devis supprimé par vous" : "");
      if (raison) {
        const date = aRepondu(statut) ? dateReponse : raison === "Devis supprimé par vous" ? supprimeLe : arreteLe;
        entrees.push({ cle: `${id}-arret`, type: "arret", date, tri: `${date ?? relances.at(-1)?.date ?? dateEnvoi} 3`, titre: "Relances arrêtées", detail: raison, devis });
      }
      return entrees;
    })
    .sort((a, b) => b.tri.localeCompare(a.tri));
}

const STATUTS_CSV = { envoi: "Envoyée", echec: "Non partie", arret: "Relances arrêtées" };

// Point-virgule et marque d'encodage : le fichier s'ouvre directement dans Excel en français.
export function journalCsv(entrees: Entree[]) {
  // L'apostrophe empêche un tableur d'exécuter un texte saisi qui commence comme une formule.
  const cellule = (v: string) => `"${v.replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
  const lignes = entrees.map((e) => [
    e.date ?? "",
    nomClient(e.devis),
    e.devis.numero,
    e.mode ?? "",
    STATUTS_CSV[e.type],
    `${e.type === "envoi" ? `${e.titre}. ` : ""}${e.detail}${e.devis.supprimeLe ? " (devis supprimé)" : ""}`,
  ]);
  return "\ufeff" + [["Date", "Client", "Devis", "Type", "Statut", "Détail"], ...lignes].map((l) => l.map(cellule).join(";")).join("\r\n");
}
