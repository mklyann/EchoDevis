import { Devis } from "./types.js";
import { addDays, daysBetween } from "./dates.js";
import { estEssai } from "./signature.js";

// Jours après l'envoi du devis où partent la 1re, la 2e et la dernière relance.
export const CALENDRIER = [1, 3, 7];
export const CLOTURE_APRES = 14;

// E-mails envoyés par le serveur, par entreprise et par jour. shortcut: Resend gratuit s'arrête à 100 par jour pour tout le site, à relever avec une offre payante.
export const PLAFOND_JOUR = 20;
export const envoisDuJour = (list: Devis[], today: string) => list.flatMap((d) => d.relances).filter((r) => r.date === today && (r.envoi_auto || r.validee)).length;

// La tâche du matin (vercel.json) démarre à 7 h UTC, dans l'heure qui suit sur l'offre gratuite de Vercel.
export function departAutomatique(maintenant: Date) {
  const depart = new Date(maintenant);
  depart.setUTCHours(7, 0, 0, 0);
  const jour = depart > maintenant ? "aujourd'hui" : "demain";
  return `${jour} entre ${depart.getHours()} h et ${depart.getHours() + 1} h`;
}

export type Action = { type: "relance"; numero: number; retard: number } | { type: "cloture"; jours: number };
export type Echeance = { devis: Devis; numero: number; prevue: string; retard: number; decalee: boolean };

export const cleClient = (d: Devis) => d.client.email.trim().toLowerCase();

// Clients qui ont arrêté toutes les relances de l'entreprise : vaut aussi pour leurs devis suivants.
export const clientsDesinscrits = (list: Devis[]) => new Set(list.filter((d) => d.desinscritTout).map(cleClient));

const actifs = (list: Devis[]) => {
  const desinscrits = clientsDesinscrits(list);
  return list.filter(
    (d) => d.statut === "en_attente" && !d.signature && !d.supprimeLe && !d.desinscrit && !d.nePasRelancer && d.consentement !== false && !desinscrits.has(cleClient(d)),
  );
};

function dateVoulue(devis: Devis): string {
  const faites = devis.relances.length;
  const auPlusTot = addDays(devis.dateEnvoi, CALENDRIER[faites]);
  if (!faites) return auPlusTot;
  // Un vieux devis saisi tard ne reçoit pas ses relances d'un coup : on garde l'écart prévu depuis la précédente.
  const derniere = devis.relances.reduce((max, r) => (r.date > max ? r.date : max), "");
  const apresDerniere = addDays(derniere, CALENDRIER[faites] - CALENDRIER[faites - 1]);
  return apresDerniere > auPlusTot ? apresDerniere : auPlusTot;
}

// Prochaine relance de chaque devis. Un client (même e-mail) en reçoit une par jour au plus : les autres glissent au lendemain.
// La liste doit contenir tous les devis de l'entreprise, même clos ou supprimés : leurs relances du jour comptent aussi.
export function echeances(list: Devis[], today: string): Echeance[] {
  const jour = (d: Devis, date: string) => `${cleClient(d)} ${date}`;
  // Un essai n'écrit qu'à l'artisan : il ne prend pas la place d'une vraie relance.
  const pris = new Set(list.filter((d) => !estEssai(d)).flatMap((d) => d.relances.map((r) => jour(d, r.date))));

  return actifs(list)
    .filter((d) => d.relances.length < CALENDRIER.length)
    .map((devis) => {
      const voulue = dateVoulue(devis);
      return { devis, voulue, depart: voulue < today ? today : voulue };
    })
    // À date égale, le devis le plus ancien passe d'abord.
    .sort((a, b) => a.depart.localeCompare(b.depart) || a.devis.dateEnvoi.localeCompare(b.devis.dateEnvoi))
    .map(({ devis, voulue, depart }) => {
      let prevue = depart;
      while (pris.has(jour(devis, prevue))) prevue = addDays(prevue, 1);
      pris.add(jour(devis, prevue));
      return { devis, numero: devis.relances.length + 1, prevue, retard: Math.max(0, daysBetween(voulue, today)), decalee: prevue !== depart };
    });
}

export function aTraiter(list: Devis[], today: string): { devis: Devis; action: Action }[] {
  const relances = echeances(list, today)
    .filter((e) => e.prevue === today)
    .map(({ devis, numero, retard }) => ({ devis, action: { type: "relance" as const, numero, retard } }));
  const clotures = actifs(list)
    .filter((d) => d.relances.length >= CALENDRIER.length && daysBetween(d.dateEnvoi, today) >= CLOTURE_APRES)
    .map((devis) => ({ devis, action: { type: "cloture" as const, jours: daysBetween(devis.dateEnvoi, today) } }));
  return [...relances, ...clotures].sort((a, b) => a.devis.dateEnvoi.localeCompare(b.devis.dateEnvoi));
}
