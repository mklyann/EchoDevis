import { CONTACT } from "../lib/contact";
import { METIERS } from "../lib/metiers";
import Logo from "./Logo";

const GROUPES: [string, [string, string][]][] = [
  [
    "Produit",
    [
      ["/fonctionnement", "Fonctionnement"],
      ["/tarifs", "Tarifs"],
      ["/agences", "Pour les agences"],
      ["/confiance", "Accord du client et données"],
      ["/demo", "Démo sans compte"],
    ],
  ],
  ["Ressources", [["/guides", "Guides de relance"], ...METIERS.map((m): [string, string] => [`/guides/${m.slug}`, m.metier])]],
  [
    "Légal",
    [
      ["/mentions-legales", "Mentions légales"],
      ["/cgu", "Conditions d'utilisation"],
      ["/confidentialite", "Confidentialité"],
    ],
  ],
  ["Contact", [[`mailto:${CONTACT}`, CONTACT]]],
];

export default function PiedDePage() {
  return (
    <footer className="pied">
      <Logo surMarine />
      <div className="groupes">
        {GROUPES.map(([titre, liens]) => (
          <nav key={titre} aria-label={titre}>
            <p>{titre}</p>
            <ul>
              {liens.map(([lien, nom]) => (
                <li key={lien}>
                  <a href={lien}>{nom}</a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
    </footer>
  );
}
