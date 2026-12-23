import { AlerteEnvoyee, Devis, STATUT_LABELS, aRepondu } from "./types.js";
import { nomClient, nomPropre } from "./format.js";
import { SIGNATURE_EN_TEST, formatHeure } from "./signature.js";
import { CALENDRIER, cleClient, clientsDesinscrits } from "./relances.js";

export type Entree = { cle: string; type: "envoi" | "echec" | "arret" | "desinscription" | "signature" | "alerte" | "suppression"; date?: string; heure?: string; titre: string; detail: string; mode?: "automatique" | "manuelle"; devis?: Devis };

// Pourquoi plus rien ne part pour ce devis, hors réponse du client.
export function arret(d: Devis, desinscrits: Set<string>) {
  if (desinscrits.has(cleClient(d))) return "Client désinscrit : plus aucune relance";
  if (d.desinscrit) return "Client désinscrit : plus de relance pour ce devis";
  if (d.consentement === false) return "Pas d'accord : jamais relancé";
  if (d.nePasRelancer) return "Relances arrêtées par vous";
  return "";
}

const ALERTES: Record<AlerteEnvoyee["type"], string> = { desinscription: "désinscription d'un client", echec: "relance non envoyée", signature: "devis signé", test: "test" };
// Date de Paris, comme le reste du journal.
const jourParis = (iso: string) => new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });

// Le jour affiché et l'heure exacte viennent du même instant. Les anciennes lignes n'ont que le jour.
const quand = (jour?: string, instant?: string | null) => (instant ? { date: jourParis(instant), heure: instant } : { date: jour });
// Pour un jour choisi ou rétabli par l'artisan : l'heure ne compte que si elle tombe ce jour-là.
const ceJour = (jour?: string, instant?: string | null) => (instant && jourParis(instant) === jour ? quand(jour, instant) : { date: jour });

// Sans date enregistrée, l'alerte envoyée dans la foulée fait foi.
export const dateDesinscription = (d: Devis) => d.desinscritA ?? d.alertes?.filter((a) => a.type === "desinscription").map((a) => a.date).sort().at(-1);
const quandDesinscrit = (d: Devis) => {
  const instant = dateDesinscription(d);
  if (instant) return quand(undefined, instant);
  // Après une réponse, la date d'arrêt est celle de la réponse : mieux vaut une date non connue qu'une date fausse.
  return aRepondu(d.statut) || d.statut === "perdu" ? {} : quand(d.arreteLe, d.arreteA);
};

const versAlerte = (a: AlerteEnvoyee, cle: string, devis?: Devis): Entree => ({
  cle,
  type: "alerte",
  ...quand(undefined, a.date),
  titre: `Alerte ${a.echec ? "non envoyée" : "envoyée"} : ${ALERTES[a.type]}`,
  detail: a.echec ?? "E-mail envoyé à votre adresse de connexion.",
  devis,
});

// Au même instant, la conséquence passe au-dessus de sa cause : l'alerte, la signature ou la désinscription, puis l'arrêt.
const RANG = ["envoi", "echec", "arret", "desinscription", "signature", "alerte", "suppression"];
const recentDAbord = (a: Entree, b: Entree) =>
  (b.date ?? "").localeCompare(a.date ?? "") || (Date.parse(b.heure ?? "") || 0) - (Date.parse(a.heure ?? "") || 0) || RANG.indexOf(b.type) - RANG.indexOf(a.type);

// Tout ce qui est parti, n'a pas pu partir ou ne partira plus, du plus récent au plus ancien.
export function journal(list: Devis[], alertesTest: AlerteEnvoyee[] = []): Entree[] {
  const desinscrits = clientsDesinscrits(list);
  const refus = new Map(list.filter((d) => d.desinscritTout).map((d) => [cleClient(d), quandDesinscrit(d)]));
  return list
    .flatMap((devis) => {
      const { id, statut, relances, dateReponse, arreteLe, arreteA, echecLe, echecA, echecRaison, supprimeLe, supprimeA, creeA, dateEnvoi, signature, alertes = [] } = devis;
      const entrees: Entree[] = relances.map((r, i) => ({
        mode: r.envoi_auto ? "automatique" : "manuelle",
        cle: `${id}-${r.date}`,
        type: "envoi",
        ...ceJour(r.date, r.note_le),
        titre: `Relance ${i + 1} sur ${CALENDRIER.length} envoyée (${r.envoi_auto ? "automatique" : "manuelle"})`,
        detail: r.envoi_auto ? "Envoyée par ÉchoDevis" : r.validee ? "Validée par vous, envoyée par ÉchoDevis" : "Depuis votre messagerie",
        devis,
      }));
      if (echecLe)
        entrees.push({
          cle: `${id}-echec`,
          type: "echec",
          ...quand(echecLe, echecA),
          titre: "Relance non envoyée",
          detail: `${echecRaison ?? "L'envoi a échoué."} Le client n'a rien reçu, la relance reste à faire.`,
          devis,
        });
      if (devis.desinscrit)
        entrees.push({
          cle: `${id}-desinscription`,
          type: "desinscription",
          ...quandDesinscrit(devis),
          titre: "Client désinscrit",
          detail: devis.desinscritTout ? "Le client ne veut plus aucune relance de votre entreprise." : "Le client ne veut plus de relance pour ce devis.",
          devis,
        });
      if (signature) {
        entrees.push({
          cle: `${id}-signature`,
          type: "signature",
          ...quand(undefined, signature.signeLe),
          titre: `Devis signé en ligne${SIGNATURE_EN_TEST ? " (essai)" : ""}`,
          detail: `Par ${nomPropre(signature.signataire)}, le ${formatHeure(signature.signeLe)}${signature.ip && `, adresse IP ${signature.ip}`}. Empreinte SHA-256 du PDF : ${signature.empreinte}`,
          devis,
        });
      }
      alertes.forEach((a, i) => entrees.push(versAlerte(a, `${id}-alerte-${i}`, devis)));
      if (supprimeLe)
        entrees.push({
          cle: `${id}-suppression`,
          type: "suppression",
          ...quand(supprimeLe, supprimeA),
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
        const propre = aRepondu(statut) ? ceJour(dateReponse, arreteA) : quand(arreteLe, arreteA);
        // Un client désinscrit de tout l'est à la date de son refus, ou de l'ajout du devis s'il est venu après.
        const duClient = !aRepondu(statut) && statut !== "perdu" ? refus.get(cleClient(devis)) : undefined;
        const arretee: Entree = { cle: `${id}-arret`, type: "arret", ...propre, titre: "Relances arrêtées", detail: raison, devis };
        const parClient = { ...arretee, heure: undefined, ...duClient };
        if (duClient && recentDAbord(arretee, parClient) > 0) entrees.push(parClient);
        // Jamais relancé faute d'accord : la date d'ajout du devis suffit.
        else entrees.push(!arretee.date && devis.consentement === false ? { ...arretee, ...quand(dateEnvoi, creeA) } : arretee);
      }
      return entrees;
    })
    .concat(alertesTest.map((a) => versAlerte(a, `test-${a.date}`)))
    .sort(recentDAbord);
}

const STATUTS_JOURNAL = { envoi: "Envoyée", echec: "Non envoyée", arret: "Relances arrêtées", desinscription: "Client désinscrit", signature: "Devis signé", alerte: "Alerte", suppression: "Devis supprimé" };

export const dateHeure = ({ date, heure }: Pick<Entree, "date" | "heure">) =>
  heure ? new Date(heure).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Paris" }) : (date?.split("-").reverse().join("/") ?? "");

// Une ligne du journal, la même à l'écran et dans le fichier.
export const COLONNES = ["Date", "Client", "E-mail", "Devis", "Manuelle ou automatique", "Statut", "Détail"];
export const ligne = (e: Entree) => [
  dateHeure(e) || "Date non connue",
  e.devis ? nomClient(e.devis) : "",
  e.devis?.client.email ?? "",
  e.devis?.numero ?? "",
  e.mode ?? "",
  STATUTS_JOURNAL[e.type],
  `${e.type === "envoi" || e.type === "alerte" ? `${e.titre}. ` : ""}${e.detail}${e.devis?.supprimeLe ? " (devis supprimé)" : ""}`,
];

// Point-virgule et marque d'encodage : le fichier s'ouvre directement dans Excel en français.
export function journalCsv(entrees: Entree[]) {
  // L'apostrophe empêche un tableur d'exécuter un texte saisi qui commence comme une formule.
  const cellule = (v: string) => `"${v.replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
  return "\ufeff" + [COLONNES, ...entrees.map(ligne)].map((l) => l.map(cellule).join(";")).join("\r\n");
}
