import { METIERS, Metier } from "../lib/metiers";
import Cartes, { Carte } from "./Cartes";
import { NomIcone } from "./Icone";

const REGLES: Carte = {
  lien: "/guides#regles",
  titre: "Les règles pour tous les métiers",
  texte: "L'accord du client, les SMS, la désinscription et le délai pour changer d'avis.",
  icone: "bouclier",
};

// sauf : le guide déjà ouvert. Sans lui, la dernière carte mène aux règles communes.
export default function CartesGuides({ sauf }: { sauf?: Metier }) {
  const guides = METIERS.filter((m) => m.slug !== sauf?.slug).map((m) => ({ lien: `/guides/${m.slug}`, titre: m.titre, texte: m.resume, icone: m.slug as NomIcone }));
  return <Cartes cartes={sauf ? guides : [...guides, REGLES]} />;
}
