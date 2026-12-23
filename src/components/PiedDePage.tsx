import { ReactNode } from "react";
import { CONTACT } from "../lib/contact";
import { METIERS } from "../lib/metiers";
import Logo from "./Logo";

const [boite, domaine] = CONTACT.split("@");

const GROUPES: [string, [string, ReactNode][]][] = [
  [
    "Produit",
    [
      ["/fonctionnement", "Fonctionnement et données"],
      ["/tarifs", "Tarifs"],
      ["/agences", "Pour les agences"],
      ["/confiance", "Confiance"],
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
  [
    "Contact",
    [
      [`mailto:${CONTACT}`, <>{boite}@<wbr />{domaine}</>],
      ["https://yannmoukoulou.com", "Conçu par Yann Moukoulou"],
      ["https://linkedin.com/in/yann-moukoulou", "LinkedIn"],
      ["https://github.com/mklyann/EchoDevis", "Code source"],
    ],
  ],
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
