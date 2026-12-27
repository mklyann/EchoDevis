import { Fragment } from "react";
import { DEMANDE_ACCES } from "../lib/contact";
import Menu from "./Menu";

// Chaque nom se comprend seul : ni description, ni prix.
const PAGES = [
  ["/fonctionnement", "Fonctionnement"],
  ["/tarifs", "Tarifs"],
  ["/agences", "Pour les agences"],
  ["/guides", "Guides de relance"],
  ["/confiance", "Accord du client et données"],
  ["/demo", "Démo sans compte"],
];

// Le menu de toutes les pages publiques, démo comprise. chemin : la page ouverte, pour marquer son entrée.
export default function MenuSite({ chemin, session }: { chemin: string; session?: boolean }) {
  return (
    <Menu titre="Menu">
      <nav aria-label="Menu du site">
        {PAGES.map(([lien, nom]) => (
          <Fragment key={lien}>
            <a href={lien} aria-current={chemin === lien ? "page" : chemin.startsWith(`${lien}/`) ? "true" : undefined}>
              {nom}
            </a>{" "}
          </Fragment>
        ))}
        <hr />
        <a href={DEMANDE_ACCES}>Demander un accès par e-mail</a>{" "}
        {/* Un seul texte : le script de session (lib/session.ts) le remplace quand un compte est ouvert. */}
        <a href="/app">{session ? "Mon espace" : "Mon espace, se connecter"}</a>
      </nav>
    </Menu>
  );
}
