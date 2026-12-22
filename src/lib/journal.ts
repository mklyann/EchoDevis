import { Devis, STATUT_LABELS, TypeAlerte, aRepondu } from "./types.js";
import { nomClient } from "./format.js";
import { SIGNATURE_EN_TEST, formatHeure } from "./signature.js";
import { CALENDRIER, cleClient, clientsDesinscrits } from "./relances.js";

export type Entree = { cle: string; type: "envoi" | "echec" | "arret" | "signature" | "alerte" | "suppression"; date?: string; tri: string; titre: string; detail: string; mode?: "automatique" | "manuelle"; devis: Devis };

// Pourquoi plus rien ne part pour ce devis, hors réponse du client.
export function arret(d: Devis, desinscrits: Set<string>) {
  if (desinscrits.has(cleClient(d))) return "Client désinscrit : plus aucune relance";
  if (d.desinscrit) return "Client désinscrit : plus de relance pour ce devis";
  if (d.consentement === false) return "Pas d'accord : jamais relancé";
  if (d.nePasRelancer) return "Relances arrêtées par vous";
  return "";
}

const ALERTES: Record<TypeAlerte, string> = { desinscription: "désinscription d'un client", echec: "relance non partie", signature: "devis signé" };
// Date de Paris, comme le reste du journal.
const jourParis = (iso: string) => new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });

// Tout ce qui est parti, n'a pas pu partir ou ne partira plus, du plus récent au plus ancien.
export function journal(list: Devis[]): Entree[] {
  const desinscrits = clientsDesinscrits(list);
  return list
    .flatMap((devis) => {
      const { id, statut, relances, dateReponse, arreteLe, echecLe, echecRaison, supprimeLe, dateEnvoi, signature, alertes = [] } = devis;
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
      if (signature) {
        const date = jourParis(signature.signeLe);
        entrees.push({
          cle: `${id}-signature`,
          type: "signature",
          date,
          tri: `${date} 4`,
          titre: `Devis signé en ligne${SIGNATURE_EN_TEST ? " (essai)" : ""}`,
          detail: `Par ${signature.signataire}, le ${formatHeure(signature.signeLe)}${signature.ip && `, adresse IP ${signature.ip}`}. Empreinte SHA-256 du PDF : ${signature.empreinte}`,
          devis,
        });
      }
      alertes.forEach((a, i) =>
        entrees.push({
          cle: `${id}-alerte-${i}`,
          type: "alerte",
          date: jourParis(a.date),
          tri: `${jourParis(a.date)} 5`,
          titre: `Alerte ${a.echec ? "non partie" : "envoyée"} : ${ALERTES[a.type]}`,
          detail: a.echec ?? `E-mail envoyé à votre adresse de connexion, le ${formatHeure(a.date)}.`,
          devis,
        }),
      );
      if (supprimeLe)
        entrees.push({
          cle: `${id}-suppression`,
          type: "suppression",
          date: supprimeLe,
          tri: `${supprimeLe} 6`,
          titre: "Devis supprimé",
          detail: relances.length ? "Ses relances déjà envoyées restent dans ce journal." : "Aucune relance n'avait été envoyée.",
          devis,
        });
      const raison = aRepondu(statut)
        ? `Le client a répondu${statut === "repondu" ? "" : `, devis ${STATUT_LABELS[statut].toLowerCase()}`}`
        : statut === "perdu"
          ? "Devis classé sans suite"
          : arret(devis, desinscrits);
      if (raison) {
        const date = aRepondu(statut) ? dateReponse : arreteLe;
        entrees.push({ cle: `${id}-arret`, type: "arret", date, tri: `${date ?? relances.at(-1)?.date ?? dateEnvoi} 3`, titre: "Relances arrêtées", detail: raison, devis });
      }
      return entrees;
    })
    .sort((a, b) => b.tri.localeCompare(a.tri));
}

const STATUTS_CSV = { envoi: "Envoyée", echec: "Non partie", arret: "Relances arrêtées", signature: "Devis signé", alerte: "Alerte", suppression: "Devis supprimé" };

// Point-virgule et marque d'encodage : le fichier s'ouvre directement dans Excel en français.
export function journalCsv(entrees: Entree[]) {
  // L'apostrophe empêche un tableur d'exécuter un texte saisi qui commence comme une formule.
  const cellule = (v: string) => `"${v.replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
  const lignes = entrees.map((e) => [
    e.date?.split("-").reverse().join("/") ?? "",
    nomClient(e.devis),
    e.devis.numero,
    e.mode ?? "",
    STATUTS_CSV[e.type],
    `${e.type === "envoi" ? `${e.titre}. ` : ""}${e.detail}${e.devis.supprimeLe ? " (devis supprimé)" : ""}`,
  ]);
  return "\ufeff" + [["Date", "Client", "Devis", "Manuelle ou automatique", "Statut", "Détail"], ...lignes].map((l) => l.map(cellule).join(";")).join("\r\n");
}
