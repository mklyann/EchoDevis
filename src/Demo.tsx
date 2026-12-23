import { useState } from "react";
import App from "./App";
import { useDevis } from "./useDevis";
import { ARTISAN_DEMO } from "./lib/demo";
import { useConfirmation } from "./components/Confirmation";
import Libelle from "./components/Libelle";
import Logo from "./components/Logo";
import Simulation from "./components/Simulation";
import ApercuClient from "./components/ApercuClient";

// Les preuves de l'accueil ouvrent la démo au bon endroit.
const LIEN = new URLSearchParams(location.search);

export default function Demo() {
  const store = useDevis();
  const { fenetre, confirmer } = useConfirmation();
  const [plafondSimule, setPlafondSimule] = useState(false);
  const [partie, setPartie] = useState(0);
  const [panneau, setPanneau] = useState<"sequence" | "apercu" | null>(LIEN.get("vue") === "apercu" ? "apercu" : null);

  return (
    // Une nouvelle clé remonte l'application : recherche, onglet et brouillons repartent aussi à zéro.
    <App
      key={partie}
      depart={partie ? undefined : { vue: LIEN.get("vue"), recherche: LIEN.get("q") }}
      store={{ ...store, plafondSimule, simulerPlafond: () => setPlafondSimule(!plafondSimule) }}
      artisan={ARTISAN_DEMO}
      entete={
        <>
          <div className="retour-site">
            <Logo />
            <nav aria-label="Site ÉchoDevis">
              <a href="/">Retour au site</a>{" "}
              <a href="/tarifs">Tarifs</a>
            </nav>
          </div>
          <h1>{`Démo : ${ARTISAN_DEMO.entreprise}`}</h1>
          <p className="muted">
            Données fictives, sans compte.{store.reprise && " Vos changements d'aujourd'hui ont été gardés."}{" "}
            <button className="lien" onClick={() =>
                confirmer({
                  titre: "Réinitialiser la démo ?",
                  texte: "Vos changements dans la démo seront effacés et les devis fictifs d'origine reviendront.",
                  action: "Réinitialiser",
                  onConfirmer: () => {
                    store.reinitialiser();
                    setPanneau(null);
                    setPlafondSimule(false);
                    setPartie(partie + 1);
                  },
                })
              }>
              Réinitialiser
            </button>
          </p>
        </>
      }
      actions={
        <>
          <button className="btn discret" onClick={() => setPanneau("sequence")}>
            <Libelle long="Lancer une séquence" court="Séquence" />
          </button>
          <button className="btn discret" onClick={() => setPanneau("apercu")}>
            <Libelle long="Aperçu client" court="Aperçu" />
          </button>
        </>
      }
    >
      {fenetre}
      {panneau === "sequence" && <Simulation onFermer={() => setPanneau(null)} />}
      {panneau === "apercu" && <ApercuClient onFermer={() => setPanneau(null)} />}
    </App>
  );
}
