import { useState } from "react";
import { useDevis } from "./useDevis";
import { aTraiter } from "./lib/relances";
import { todayIso } from "./lib/dates";
import { ARTISAN_DEMO } from "./lib/demo";
import TableauDeBord from "./components/TableauDeBord";
import FileRelances from "./components/FileRelances";
import ListeDevis from "./components/ListeDevis";
import FormulaireDevis from "./components/FormulaireDevis";

type Vue = "relances" | "tableau" | "devis";

export default function App() {
  const store = useDevis();
  const [vue, setVue] = useState<Vue>("relances");
  const [formulaire, setFormulaire] = useState(false);
  const today = todayIso();
  const file = aTraiter(store.devis, today);

  const onglets: [Vue, string][] = [
    ["relances", `À relancer (${file.length})`],
    ["tableau", "Tableau de bord"],
    ["devis", "Tous les devis"],
  ];

  return (
    <div className="app">
      <header className="entete">
        <div>
          <h1>Relance de devis</h1>
          <p className="muted">{ARTISAN_DEMO.entreprise}, données de démonstration</p>
        </div>
        <div className="actions">
          <button className="btn" onClick={() => setFormulaire(true)}>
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
        {vue === "devis" && <ListeDevis devis={store.devis} today={today} onStatut={store.changerStatut} onSupprimer={store.supprimer} />}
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
