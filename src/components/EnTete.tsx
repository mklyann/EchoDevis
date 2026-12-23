import { ReactNode, useSyncExternalStore } from "react";
import Logo from "./Logo";
import Menu from "./Menu";

const RUBRIQUES = [
  ["/fonctionnement", "Fonctionnement"],
  ["/tarifs", "Tarifs"],
  ["/guides", "Guides"],
  ["/agences", "Agences"],
  ["/confiance", "Confiance"],
];

// La session se lit sans charger Supabase, et se relit quand un autre onglet se connecte ou au retour en arrière.
const session = () => Object.keys(localStorage).some((cle) => /^sb-.+-auth-token$/.test(cle));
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
  const connecte = useSyncExternalStore(suivre, session, () => false);

  const liens = RUBRIQUES.map(([lien, nom]) => (
    <a key={lien} href={lien} aria-current={chemin === lien ? "page" : chemin.startsWith(`${lien}/`) ? "true" : undefined}>
      {nom}
    </a>
  ));
  const compte: ReactNode = <a href="/app">{connecte ? "Mon espace" : "Se connecter"}</a>;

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
        <span className="compte">{compte}</span>
        <Menu titre="Menu">
          <nav aria-label="Menu du site">
            {liens}
            {compte}
          </nav>
        </Menu>
        <a className="btn" href="/demo">
          Voir la démo
        </a>
      </header>
    </>
  );
}
