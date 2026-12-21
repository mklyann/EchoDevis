import { useState } from "react";
import App from "./App";
import { useDevis } from "./useDevis";
import { ARTISAN_DEMO } from "./lib/demo";
import Simulation from "./components/Simulation";
import ApercuClient from "./components/ApercuClient";

export default function Demo() {
  const store = useDevis();
  const [panneau, setPanneau] = useState<"sequence" | "apercu" | null>(null);

  return (
    <App
      store={store}
      artisan={ARTISAN_DEMO}
      entete={
        <>
          <a href="/">
            <img className="logo" src="/logo.png" alt="ÉchoDevis, retour à l'accueil" />
          </a>
          <h1>Démo : {ARTISAN_DEMO.entreprise}</h1>
          <p className="muted">
            Données fictives, sans compte.{" "}
            <button className="lien" onClick={() => confirm("Remettre les données de démonstration ?") && store.reinitialiser()}>
              Réinitialiser
            </button>
          </p>
        </>
      }
      actions={
        <>
          <button className="btn discret" onClick={() => setPanneau("sequence")}>
            Lancer une séquence
          </button>
          <button className="btn discret" onClick={() => setPanneau("apercu")}>
            Aperçu client
          </button>
        </>
      }
    >
      {panneau === "sequence" && <Simulation onFermer={() => setPanneau(null)} />}
      {panneau === "apercu" && <ApercuClient onFermer={() => setPanneau(null)} />}
    </App>
  );
}
