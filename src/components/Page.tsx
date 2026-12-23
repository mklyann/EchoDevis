import { ReactNode } from "react";
import { DEMANDE_ACCES } from "../lib/contact";
import Icone, { NomIcone } from "./Icone";
import Logo from "./Logo";
import Menu from "./Menu";
import PiedDePage from "./PiedDePage";

const LIENS = (
  <>
    <a href="/fonctionnement">Fonctionnement</a>
    <a href="/tarifs">Tarifs</a>
    <a href="/guides">Guides</a>
    <a href="/agences">Agences</a>
    <a href="/confiance">Confiance</a>
  </>
);

export function Appel() {
  return (
    <section className="appel bande">
      <h2>Gratuit pendant la phase de test</h2>
      <p>Puis 19 € par mois, sans engagement.</p>
      <div className="actions">
        <a className="btn clair" href={DEMANDE_ACCES}>
          Demander un accès
        </a>
        <a className="btn contour" href="/demo">
          Essayer la démo
        </a>
      </div>
    </section>
  );
}

type Props = { surtitre: string; titre: ReactNode; phrase: ReactNode; icone: NomIcone; clair?: boolean; actions?: ReactNode; children?: ReactNode };

// Le gabarit des pages autour de l'accueil : en-tête, bandeau de titre, contenu, appel final et pied de page.
export default function Page({ surtitre, titre, phrase, icone, clair, actions, children }: Props) {
  return (
    <div className="app accueil vitrine">
      <header className="entete">
        <Logo />
        <nav className="liens-site" aria-label="Pages du site">
          {LIENS}
        </nav>
        <Menu titre="Menu">{LIENS}</Menu>
        <a className="btn" href="/demo">
          Voir la démo
        </a>
      </header>
      <section className={clair ? "bande tete claire" : "bande tete"}>
        <p className="surtitre">
          <Icone nom={icone} /> {surtitre}
        </p>
        <h1>{titre}</h1>
        <p className="accroche">{phrase}</p>
        {actions && <div className="actions">{actions}</div>}
      </section>
      {children}
      <Appel />
      <PiedDePage />
    </div>
  );
}
