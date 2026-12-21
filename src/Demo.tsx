import { useState } from "react";
import App from "./App";
import { useDevis } from "./useDevis";
import { ARTISAN_DEMO } from "./lib/demo";
import Simulation from "./components/Simulation";

export default function Demo() {
  const store = useDevis();
  const [simulation, setSimulation] = useState(false);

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
          <p className="muted">Données fictives, sans compte. Lancez une séquence pour voir une réponse l'arrêter.</p>
        </>
      }
      actions={
        <>
          <button className="btn" onClick={() => setSimulation(true)}>
            Lancer une séquence
          </button>
          <button className="btn discret" onClick={() => confirm("Remettre les données de démonstration ?") && store.reinitialiser()}>
            Réinitialiser
          </button>
        </>
      }
    >
      {simulation && <Simulation onFermer={() => setSimulation(false)} />}
    </App>
  );
}
