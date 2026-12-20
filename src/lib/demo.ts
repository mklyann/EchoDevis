import { Artisan, Devis, Statut } from "./types";
import { addDays, daysBetween } from "./dates";
import { CALENDRIER, CLOTURE_APRES } from "./relances";
import { relanceModele } from "./modeles";

export const ARTISAN_DEMO: Artisan = {
  entreprise: "Morel Plomberie Chauffage",
  signataire: "Julien Morel",
  telephone: "06 12 34 56 78",
};

const PRENOMS = ["Camille", "Nicolas", "Sophie", "Thomas", "Laura", "Mehdi", "Claire", "Antoine", "Inès", "Julie", "Karim", "Élodie", "Hugo", "Sarah", "Olivier", "Fatou", "Pierre", "Manon", "Romain", "Léa"];
const NOMS = ["Martin", "Bernard", "Dubois", "Lefèvre", "Garnier", "Benali", "Roux", "Fontaine", "Mercier", "Chevalier", "Diallo", "Lambert", "Faure", "Girard", "Moreau", "Nguyen", "Perrin", "Rousseau", "Blanc", "Henry"];
const VILLES = ["Lyon", "Villeurbanne", "Caluire-et-Cuire", "Bron", "Vénissieux", "Écully", "Oullins", "Tassin-la-Demi-Lune"];
const SOCIETES = ["SCI Les Tilleuls", "Cabinet Faure", "Boulangerie Girard", "Syndic Rhône Habitat", "Restaurant Le Comptoir"];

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

// Probabilité de répondre dans chaque fenêtre : avant toute relance, puis après la 1re, la 2e et la 3e.
const CHANCES = [0.28, 0.24, 0.2, 0.12];

export function genererDemo(today: string, nombre = 70, seed = 7): Devis[] {
  const rand = mulberry32(seed);
  const pick = <T>(arr: T[]) => arr[Math.floor(rand() * arr.length)];
  const list: Devis[] = [];

  for (let i = 0; i < nombre; i++) {
    const dateEnvoi = addDays(today, -Math.floor((i / nombre) * 140 + rand() * 3) - 1);
    const [travaux, min, max] = pick(TRAVAUX);
    const prenom = pick(PRENOMS);
    const nom = pick(NOMS);
    const professionnel = rand() < 0.2;
    const email = professionnel
      ? `contact@${pick(SOCIETES).toLowerCase().normalize("NFD").replace(/[^a-z]/g, "")}.fr`
      : `${prenom}.${nom}`.toLowerCase().normalize("NFD").replace(/[^a-z.]/g, "") + "@exemple.fr";

    const devis: Devis = {
      id: `demo-${i}`,
      numero: "",
      client: { prenom, nom, email, ville: pick(VILLES), professionnel },
      travaux,
      montant: Math.round((min + rand() * (max - min)) / 10) * 10,
      dateEnvoi,
      statut: "en_attente",
      relances: [],
    };

    // Un artisan sur trois ne relance pas : la comparaison du tableau de bord vient de là.
    const relance = rand() > 0.33;
    const bornes = [0, ...CALENDRIER, CLOTURE_APRES + 10];

    for (let k = 0; k < CHANCES.length; k++) {
      const debut = addDays(dateEnvoi, bornes[k]);
      if (debut > today) break;
      if (k > 0) {
        if (!relance) break;
        // Les relances des trois derniers jours ne sont pas encore faites : elles apparaissent dans la file.
        if (daysBetween(debut, today) < 3) break;
        devis.relances.push({ date: debut, ...relanceModele(devis, k, ARTISAN_DEMO) });
      }
      if (rand() < CHANCES[k] * (relance || k === 0 ? 1 : 0)) {
        const fin = Math.min(bornes[k + 1], daysBetween(dateEnvoi, today));
        const jour = bornes[k] + 1 + Math.floor(rand() * Math.max(fin - bornes[k] - 1, 1));
        devis.dateReponse = addDays(dateEnvoi, Math.min(jour, daysBetween(dateEnvoi, today)));
        devis.statut = rand() < 0.62 ? "accepte" : "refuse";
        break;
      }
    }

    if (devis.statut === "en_attente" && daysBetween(dateEnvoi, today) > CLOTURE_APRES + 14) {
      devis.statut = "perdu" as Statut;
    }
    list.push(devis);
  }

  list.sort((a, b) => a.dateEnvoi.localeCompare(b.dateEnvoi));
  list.forEach((d, i) => (d.numero = `D-${d.dateEnvoi.slice(0, 4)}-${String(i + 101).padStart(4, "0")}`));
  return list.reverse();
}
