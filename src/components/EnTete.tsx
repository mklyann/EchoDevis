import { ReactNode, useEffect, useState } from "react";
import Logo from "./Logo";
import Menu from "./Menu";

const RUBRIQUES = [
  ["/fonctionnement", "Fonctionnement"],
  ["/tarifs", "Tarifs"],
  ["/guides", "Guides"],
  ["/agences", "Agences"],
  ["/confiance", "Confiance"],
];

// L'en-tête de toutes les pages publiques. chemin : la page ouverte, pour marquer sa rubrique.
export default function EnTete({ chemin }: { chemin: string }) {
  // Page écrite à la construction : la session n'est lue qu'ensuite, sans charger Supabase.
  const [connecte, setConnecte] = useState(false);
  useEffect(() => setConnecte(Object.keys(localStorage).some((cle) => /^sb-.+-auth-token$/.test(cle))), []);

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
