import { Fragment, ReactNode } from "react";
import { DEMANDE_ACCES } from "../lib/contact";
import { TVA } from "../lib/questions";
import EnTete from "./EnTete";
import Icone, { NomIcone } from "./Icone";
import PiedDePage from "./PiedDePage";
import Sommaire, { Entrees } from "./Sommaire";

export function Appel({ agences }: { agences?: boolean }) {
  const [titre, phrase, lien, action] = agences
    ? ["Pilote gratuit et sans engagement", `Puis à partir de 15 € HT par entreprise cliente et par mois. ${TVA}`, "#pilote", "Demander un pilote"]
    : ["Gratuit pendant la phase de test", `Puis 19 € HT par mois, sans engagement. ${TVA}`, DEMANDE_ACCES, "Demander un accès par e-mail"];
  return (
    <section className="appel bande">
      <h2>{titre}</h2>
      <p>{phrase}</p>
      <div className="actions">
        <a className="btn clair" href={lien}>
          {action}
        </a>{" "}
        <a className="btn contour" href="/demo">
          Démo sans compte
        </a>
      </div>
    </section>
  );
}

type Props = {
  chemin: string;
  // Avec un fil d'Ariane, la page ouverte en est le dernier maillon : pas de surtitre en plus.
  surtitre?: string;
  titre: ReactNode;
  phrase: ReactNode;
  icone?: NomIcone;
  clair?: boolean;
  actions?: ReactNode;
  // À droite du titre sur ordinateur, dessous sur mobile. Sans lui, le bandeau est centré.
  visuel?: ReactNode;
  // Pages parentes, de l'accueil à la page ouverte.
  fil?: [chemin: string, nom: string][];
  sommaire?: Entrees;
  // Pages légales : on y vient lire un texte, pas une offre.
  sansAppel?: boolean;
  children?: ReactNode;
};

// Le gabarit des pages autour de l'accueil : en-tête, bandeau de titre, contenu, appel final et pied de page.
export default function Page({ chemin, surtitre, titre, phrase, icone, clair, actions, visuel, fil, sommaire, sansAppel, children }: Props) {
  return (
    <div className="app accueil vitrine">
      <EnTete chemin={chemin} />
      <main id="contenu" tabIndex={-1}>
        <section className={`bande tete${clair ? " claire" : ""}${visuel ? " double" : ""}`}>
          <div>
            {fil && (
              <nav className="fil" aria-label="Fil d'Ariane">
                <a href="/">Accueil</a>
                {fil.map(([lien, nom]) => (
                  <Fragment key={lien}>
                    {" "}
                    {lien === chemin ? (
                      <span className="surtitre" aria-current="page">
                        {icone && <Icone nom={icone} />}
                        {nom}
                      </span>
                    ) : (
                      <a href={lien}>{nom}</a>
                    )}
                  </Fragment>
                ))}
              </nav>
            )}
            {surtitre && <p className="surtitre">{surtitre}</p>}
            <h1>{titre}</h1>
            <p className="accroche">{phrase}</p>
            {actions && <div className="actions">{actions}</div>}
          </div>
          {visuel}
        </section>
        {sommaire ? (
          <div className="avec-sommaire">
            <Sommaire entrees={sommaire} />
            {children}
          </div>
        ) : (
          children
        )}
        {!sansAppel && <Appel agences={chemin === "/agences"} />}
      </main>
      <PiedDePage />
    </div>
  );
}
