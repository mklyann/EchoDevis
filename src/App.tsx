import { ReactNode, useState } from "react";
import { Artisan, Devis, Reglages, Relance, Statut } from "./lib/types";
import { aTraiter, echeances } from "./lib/relances";
import { todayIso } from "./lib/dates";
import TableauDeBord from "./components/TableauDeBord";
import FileRelances from "./components/FileRelances";
import ListeDevis from "./components/ListeDevis";
import FormulaireDevis from "./components/FormulaireDevis";

type Vue = "relances" | "tableau" | "devis";

export type Store = {
  devis: Devis[];
  ajouter: (d: Devis) => void;
  relancer: (id: string, relance: Relance) => void;
  changerStatut: (id: string, statut: Statut) => void;
  regler: (id: string, reglages: Reglages) => void;
  supprimer: (id: string) => void;
};

type Props = { store: Store; artisan: Artisan; entete: ReactNode; actions?: ReactNode; children?: ReactNode };

export default function App({ store, artisan, entete, actions, children }: Props) {
  const [vue, setVue] = useState<Vue>("relances");
  const [formulaire, setFormulaire] = useState(false);
  const today = todayIso();
  const file = aTraiter(store.devis, today);
  const suite = echeances(store.devis, today);

  const onglets: [Vue, string][] = [
    ["relances", `À relancer (${file.length})`],
    ["devis", "Tous les devis"],
    ["tableau", "Tableau de bord"],
  ];

  return (
    <div className="app">
      <header className="entete">
        <div>{entete}</div>
        <div className="actions">
          {actions}
          <button className="btn discret" onClick={() => setFormulaire(true)}>
            Nouveau devis
          </button>
        </div>
      </header>

      {children}

      <nav className="onglets">
        {onglets.map(([cle, label]) => (
          <button key={cle} className={vue === cle ? "onglet actif" : "onglet"} onClick={() => setVue(cle)}>
            {label}
          </button>
        ))}
      </nav>

      <main>
        {vue === "relances" && (
          <FileRelances
            file={file}
            aVenir={suite.filter((e) => e.prevue > today)}
            today={today}
            artisan={artisan}
            onRelance={store.relancer}
            onStatut={store.changerStatut}
            onArret={(id) => store.regler(id, { nePasRelancer: true })}
          />
        )}
        {vue === "tableau" && <TableauDeBord devis={store.devis} />}
        {vue === "devis" && (
          <ListeDevis
            devis={store.devis}
            echeances={suite}
            today={today}
            onStatut={store.changerStatut}
            onRegler={store.regler}
            onSupprimer={store.supprimer}
          />
        )}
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
