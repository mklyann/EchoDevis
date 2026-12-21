import { useState } from "react";
import { useDevis } from "./useDevis";
import { aTraiter } from "./lib/relances";
import { todayIso } from "./lib/dates";
import { ARTISAN_DEMO } from "./lib/demo";
import TableauDeBord from "./components/TableauDeBord";
import FileRelances from "./components/FileRelances";
import ListeDevis from "./components/ListeDevis";
import FormulaireDevis from "./components/FormulaireDevis";
import Simulation from "./components/Simulation";
import Cadre from "./components/Cadre";

type Vue = "relances" | "tableau" | "devis" | "cadre";

export default function App() {
  const store = useDevis();
  const [vue, setVue] = useState<Vue>("tableau");
  const [simulation, setSimulation] = useState(false);
  const [formulaire, setFormulaire] = useState(false);
  const today = todayIso();
  const file = aTraiter(store.devis, today);

  const onglets: [Vue, string][] = [
    ["tableau", "Tableau de bord"],
    ["relances", `À relancer (${file.length})`],
    ["devis", "Tous les devis"],
    ["cadre", "Cadre et limites"],
  ];

  return (
    <div className="app">
      <header className="entete">
        <div>
          <h1>Relance de devis</h1>
          <p className="accroche">
            Beaucoup de devis restent sans réponse parce que personne ne relance le client. Cet outil repère les devis en attente,
            rédige des relances au ton humain et s'arrête dès que le client répond.
          </p>
          <p className="muted petit">
            Pour les artisans du bâtiment, en marque blanche pour les agences qui les accompagnent. Démo publique sur les données fictives
            de {ARTISAN_DEMO.entreprise}, sans compte.
          </p>
        </div>
        <div className="actions">
          <button className="btn" onClick={() => setSimulation(true)}>
            Lancer la démo
          </button>
          <button className="btn discret" onClick={() => setFormulaire(true)}>
            Nouveau devis
          </button>
          <button
            className="btn discret"
            onClick={() => confirm("Remettre les données de démonstration ?") && store.reinitialiser()}
          >
            Réinitialiser
          </button>
        </div>
      </header>

      {simulation && <Simulation onFermer={() => setSimulation(false)} />}

      <nav className="onglets">
        {onglets.map(([cle, label]) => (
          <button key={cle} className={vue === cle ? "onglet actif" : "onglet"} onClick={() => setVue(cle)}>
            {label}
          </button>
        ))}
      </nav>

      <main>
        {vue === "relances" && (
          <FileRelances file={file} today={today} artisan={ARTISAN_DEMO} onRelance={store.relancer} onStatut={store.changerStatut} />
        )}
        {vue === "tableau" && <TableauDeBord devis={store.devis} />}
        {vue === "cadre" && <Cadre />}
        {vue === "devis" && <ListeDevis devis={store.devis} today={today} onStatut={store.changerStatut} />}
      </main>

      {formulaire && (
        <FormulaireDevis
          numero={`D-${today.slice(0, 4)}-${String(store.devis.length + 101).padStart(4, "0")}`}
          onAnnuler={() => setFormulaire(false)}
          onValider={(d) => {
            store.ajouter(d);
            setFormulaire(false);
            setVue("devis");
          }}
        />
      )}
    </div>
  );
}
