import { Fragment, useSyncExternalStore } from "react";
import { connecte } from "../lib/session";
import Logo from "./Logo";
import MenuSite from "./MenuSite";

const RUBRIQUES = [
  ["/fonctionnement", "Fonctionnement"],
  ["/tarifs", "Tarifs"],
  ["/guides", "Guides"],
  ["/agences", "Agences"],
  ["/confiance", "Confiance"],
];

// La session se relit quand un autre onglet se connecte, ou au retour en arrière.
function suivre(relire: () => void) {
  addEventListener("storage", relire);
  addEventListener("pageshow", relire);
  return () => {
    removeEventListener("storage", relire);
    removeEventListener("pageshow", relire);
  };
}

// L'en-tête de toutes les pages publiques. chemin : la page ouverte, pour marquer sa rubrique.
export default function EnTete({ chemin }: { chemin: string }) {
  const session = useSyncExternalStore(suivre, connecte, () => false);

  const liens = RUBRIQUES.map(([lien, nom]) => (
    <Fragment key={lien}>
      <a href={lien} aria-current={chemin === lien ? "page" : chemin.startsWith(`${lien}/`) ? "true" : undefined}>
        {nom}
      </a>{" "}
    </Fragment>
  ));

  return (
    <>
      <a className="btn evitement" href="#contenu">
        Aller au contenu
      </a>
      <header className="entete">
        <Logo lien={chemin !== "/"} />
        <nav className="liens-site" aria-label="Pages du site">
          {liens}
        </nav>
        <span className="compte">
          <a href="/app">{session ? "Mon espace" : "Se connecter"}</a>
        </span>{" "}
        <a className="btn" href="/demo">
          Voir la démo
        </a>
        <MenuSite chemin={chemin} session={session} />
      </header>
    </>
  );
}
