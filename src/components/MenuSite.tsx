import { Fragment } from "react";
import { DEMANDE_ACCES } from "../lib/contact";
import Menu from "./Menu";

// Mêmes noms que le pied de page. La description répond à ce que le visiteur se demande avant de choisir.
const GROUPES: [string, [string, string, string][]][] = [
  [
    "Produit",
    [
      ["/fonctionnement", "Fonctionnement", "La relance part après votre validation"],
      ["/tarifs", "Tarifs", "Gratuit pendant le test, puis 19\u00a0€ HT par mois"],
      ["/agences", "Pour les agences", "Relance de devis à revendre à vos clients artisans, dès 15\u00a0€ HT par entreprise cliente"],
    ],
  ],
  [
    "Ressources",
    [
      ["/guides", "Guides de relance", "Modèles et conseils par métier"],
      ["/confiance", "Confiance", "Accord du client, désinscription et données"],
      ["/demo", "Démo sans compte", "2 minutes, données fictives"],
    ],
  ],
  ["Compte", [[DEMANDE_ACCES, "Demander un accès", "Nouveau ? Testez gratuitement, par e-mail"]]],
];

// Le menu de toutes les pages publiques, démo comprise. chemin : la page ouverte, pour marquer son entrée.
export default function MenuSite({ chemin, session }: { chemin: string; session?: boolean }) {
  return (
    <Menu titre="Menu">
      <nav aria-label="Menu du site">
        {GROUPES.map(([titre, liens]) => (
          <div key={titre} role="group" aria-label={titre}>
            <p className="groupe">{titre}</p>
            {liens.map(([lien, nom, description]) => (
              <Fragment key={lien}>
                <a href={lien} aria-current={chemin === lien ? "page" : chemin.startsWith(`${lien}/`) ? "true" : undefined}>
                  <strong>{nom}</strong> <small>{description}</small>
                </a>{" "}
              </Fragment>
            ))}
          </div>
        ))}
        {/* Compte ouvert : « Mon espace » seul, comme l'écrit déjà le script de session (lib/session.ts). */}
        <a className="espace" href="/app">
          {session ? (
            "Mon espace"
          ) : (
            <>
              <strong>Mon espace, se connecter</strong> <small>Déjà un accès ? Connectez-vous</small>
            </>
          )}
        </a>
      </nav>
    </Menu>
  );
}
