import { Artisan, Devis } from "./types.js";
import { addDays, daysBetween } from "./dates.js";
import { CALENDRIER, CLOTURE_APRES, aTraiter } from "./relances.js";
import { relanceModele } from "./modeles.js";
import { Marque, texteSur } from "./marque.js";

export const ARTISAN_DEMO: Artisan = {
  entreprise: "Morel Plomberie Chauffage",
  signataire: "Julien Morel",
  telephone: "06 12 34 56 78",
};

const COULEUR = "relance-devis:couleur";
export const COULEURS_DEMO = ["#14708a", "#a8431c", "#2f6b3c", "#f2b632"];
export const choisirCouleur = (couleur: string) => localStorage.setItem(COULEUR, couleur);
// La goutte d'eau de Morel Plomberie, dessinée dans la couleur choisie.
const logoDemo = (couleur: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 88 88" width="88" height="88"><rect width="88" height="88" rx="14" fill="${couleur}"/><path d="M44 14c11 14 19 23 19 34a19 19 0 0 1-38 0c0-11 8-20 19-34z" fill="${texteSur(couleur)}"/><path d="M35 58V40l9 10 9-10v18" fill="none" stroke="${couleur}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  )}`;
export function marqueDemo(): Marque {
  const couleur = globalThis.localStorage?.getItem(COULEUR) ?? COULEURS_DEMO[0];
  return { nom: ARTISAN_DEMO.entreprise, couleur, logoUrl: logoDemo(couleur) };
}

const PRENOMS = ["Camille", "Nicolas", "Sophie", "Thomas", "Laura", "Mehdi", "Claire", "Antoine", "Inès", "Julie", "Karim", "Élodie", "Hugo", "Sarah", "Olivier", "Fatou", "Pierre", "Manon", "Romain", "Léa"];
const NOMS = ["Martin", "Bernard", "Dubois", "Lefèvre", "Garnier", "Benali", "Roux", "Fontaine", "Mercier", "Chevalier", "Diallo", "Lambert", "Faure", "Girard", "Moreau", "Nguyen", "Perrin", "Rousseau", "Blanc", "Henry"];
const VILLES = ["Lyon", "Villeurbanne", "Caluire-et-Cuire", "Bron", "Vénissieux", "Écully", "Oullins", "Tassin-la-Demi-Lune"];

const TRAVAUX: [string, number, number][] = [
  ["Remplacement d'un chauffe-eau électrique 200 L", 1100, 1900],
  ["Installation d'une pompe à chaleur air-eau", 9000, 15000],
  ["Rénovation complète d'une salle de bains", 6500, 14000],
  ["Remplacement d'une chaudière gaz à condensation", 3800, 6200],
  ["Création d'une douche à l'italienne", 3200, 6800],
  ["Recherche et réparation de fuite", 350, 900],
  ["Remplacement des radiateurs du logement", 2400, 5200],
  ["Entretien annuel et désembouage du circuit de chauffage", 280, 650],
  ["Mise aux normes de l'arrivée d'eau", 900, 2200],
  ["Installation d'un adoucisseur d'eau", 1500, 2900],
];

// Générateur pseudo-aléatoire à graine : la démo affiche les mêmes données à chaque réinitialisation.
function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const SANS_ACCORD = { prenom: "Paul", nom: "Vidal", email: "paul.vidal@exemple.fr", ville: "Lyon" };

// Probabilité de répondre dans chaque fenêtre : avant toute relance, puis après la 1re, la 2e et la 3e.
const CHANCES = [0.2, 0.22, 0.2, 0.14];

export function genererDemo(today: string, nombre = 70, seed = 7): Devis[] {
  const rand = mulberry32(seed);
  const pick = <T>(arr: T[]) => arr[Math.floor(rand() * arr.length)];
  const list: Devis[] = [];

  for (let i = 0; i < nombre; i++) {
    const dateEnvoi = addDays(today, -Math.floor((i / nombre) * 140 + rand() * 3) - 1);
    const [travaux, min, max] = pick(TRAVAUX);
    const prenom = pick(PRENOMS);
    const nom = pick(NOMS);
    const email = `${prenom}.${nom}`.toLowerCase().normalize("NFD").replace(/[^a-z.]/g, "") + "@exemple.fr";

    const devis: Devis = {
      id: `demo-${i}`,
      numero: "",
      client: { prenom, nom, email, ville: pick(VILLES) },
      travaux,
      montant: Math.round((min + rand() * (max - min)) / 10) * 10,
      dateEnvoi,
      statut: "en_attente",
      relances: [],
    };

    // Un artisan sur trois ne relance pas : la comparaison du tableau de bord vient de là.
    const relance = rand() > 0.33;
    const age = daysBetween(dateEnvoi, today);
    const bornes = [0, ...CALENDRIER, age];

    for (let k = 0; k < CHANCES.length && bornes[k] < age; k++) {
      // Les relances des trois derniers jours ne sont pas encore faites : elles apparaissent dans la file.
      if (k > 0 && (!relance || age - bornes[k] < 3)) break;
      if (k > 0) devis.relances.push({ date: addDays(dateEnvoi, bornes[k]), ...relanceModele(devis, k, ARTISAN_DEMO), envoi_auto: i % 2 === 0 });
      if (rand() < CHANCES[k]) {
        const fin = Math.min(bornes[k + 1] ?? age, age);
        devis.dateReponse = addDays(dateEnvoi, Math.min(bornes[k] + 1 + Math.floor(rand() * (fin - bornes[k])), age));
        devis.statut = rand() < 0.62 ? "accepte" : "refuse";
        break;
      }
    }

    if (devis.statut === "en_attente" && daysBetween(dateEnvoi, today) > CLOTURE_APRES + 14) {
      devis.statut = "perdu";
      devis.arreteLe = addDays(dateEnvoi, CLOTURE_APRES + 14);
    }
    list.push(devis);
  }

  // Deux cas à montrer : un devis sans accord, et un second devis pour un client déjà relancé aujourd'hui.
  const hier = addDays(today, -1);
  const relance = aTraiter(list, today).find((x) => x.action.type === "relance");
  const ajout = { numero: "", dateEnvoi: hier, statut: "en_attente" as const, relances: [] };
  list.unshift({ ...ajout, id: `demo-${nombre}`, client: SANS_ACCORD, travaux: "Remplacement d'un robinet thermostatique", montant: 260, consentement: false, arreteLe: hier });
  if (relance) list.unshift({ ...ajout, id: `demo-${nombre + 1}`, client: relance.devis.client, travaux: "Pose d'un lave-mains", montant: 480 });

  list.sort((a, b) => a.dateEnvoi.localeCompare(b.dateEnvoi));
  list.forEach((d, i) => (d.numero = `D-${d.dateEnvoi.slice(0, 4)}-${String(i + 101).padStart(4, "0")}`));
  return list.reverse();
}
