import { ReactNode, useEffect, useState } from "react";
import { Artisan, Devis, Reglages, Relance, STATUT_LABELS, Statut } from "./lib/types";
import { aTraiter, echeances } from "./lib/relances";
import { todayIso } from "./lib/dates";
import TableauDeBord from "./components/TableauDeBord";
import FileRelances from "./components/FileRelances";
import Journal from "./components/Journal";
import ListeDevis from "./components/ListeDevis";
import FormulaireDevis from "./components/FormulaireDevis";
import ImportDevis from "./components/ImportDevis";
import { nomClient } from "./lib/format";
import { numeroSuivant } from "./lib/importCsv";

type Vue = "relances" | "tableau" | "devis" | "journal";

// Une écriture qui échoue renvoie false : l'interface n'annonce alors rien.
type Ecriture = void | Promise<boolean>;

export type Store = {
  devis: Devis[];
  ajouter: (devis: Devis[]) => Ecriture;
  relancer: (id: string, relance: Relance) => Ecriture;
  annulerRelance: (id: string, date: string) => Ecriture;
  changerStatut: (id: string, statut: Statut, dateReponse?: string) => Ecriture;
  regler: (id: string, reglages: Reglages) => Ecriture;
  supprimer: (id: string) => Ecriture;
  // Envoi immédiat par le serveur, absent de la démo et quand l'envoi automatique est désactivé.
  envoyer?: (id: string) => Promise<boolean>;
};

type Avis = { texte: string; annuler?: () => Ecriture };

type Props = { store: Store; artisan: Artisan; entete: ReactNode; actions?: ReactNode; children?: ReactNode };

export default function App({ store, artisan, entete, actions, children }: Props) {
  const [vue, setVue] = useState<Vue>("relances");
  const [fenetre, setFenetre] = useState<"devis" | "import" | null>(null);
  const [recherche, setRecherche] = useState("");
  const [avis, setAvis] = useState<Avis | null>(null);
  const today = todayIso();
  // Les fonctions de relance ont besoin de tous les devis, supprimés compris, pour respecter les refus et la limite par jour.
  const presents = store.devis.filter((d) => !d.supprimeLe);
  const file = aTraiter(store.devis, today);
  const suite = echeances(store.devis, today);

  useEffect(() => {
    if (!avis) return;
    const t = setTimeout(() => setAvis(null), 10000);
    return () => clearTimeout(t);
  }, [avis]);

  async function faire(ecriture: Ecriture, id: string, texte: string, annuler?: () => Ecriture) {
    const d = store.devis.find((x) => x.id === id)!;
    if ((await ecriture) !== false) setAvis({ texte: `${nomClient(d)} : ${texte}`, annuler });
  }

  async function ajouter(devis: Devis[], texte: string) {
    if ((await store.ajouter(devis)) !== false) setAvis({ texte });
    setFenetre(null);
    setRecherche("");
    setVue("devis");
  }

  function changerStatut(id: string, statut: Statut) {
    const avant = store.devis.find((d) => d.id === id)!;
    faire(store.changerStatut(id, statut), id, `devis passé en « ${STATUT_LABELS[statut]} »`, () =>
      store.changerStatut(id, avant.statut, avant.dateReponse),
    );
  }

  function regler(id: string, reglages: Reglages) {
    const { consentement, nePasRelancer } = store.devis.find((d) => d.id === id)!;
    const texte =
      reglages.consentement !== undefined
        ? reglages.consentement
          ? "accord enregistré"
          : "accord retiré, plus de relance"
        : reglages.nePasRelancer
          ? "relances arrêtées"
          : "relances reprises";
    faire(store.regler(id, reglages), id, texte, () => store.regler(id, { consentement: consentement !== false, nePasRelancer: !!nePasRelancer }));
  }

  const onglets: [Vue, ReactNode][] = [
    ["relances", `À relancer (${file.length})`],
    ["devis", "Devis"],
    ["journal", "Journal"],
    ["tableau", <>Tableau<span className="large"> de bord</span></>],
  ];

  return (
    <div className="app">
      <header className="entete">
        <div>{entete}</div>
        <div className="actions">
          <button className="btn" onClick={() => setFenetre("devis")}>
            Nouveau devis
          </button>
          <button className="btn discret" onClick={() => setFenetre("import")}>
            Importer des devis
          </button>
          {actions}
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
            recherche={recherche}
            onRecherche={setRecherche}
            artisan={artisan}
            onRelance={(id, r) => faire(store.relancer(id, r), id, "relance marquée comme envoyée", () => store.annulerRelance(id, r.date))}
            onStatut={changerStatut}
            onArret={(id) => regler(id, { nePasRelancer: true })}
            onEnvoi={store.envoyer && ((id) => faire(store.envoyer!(id), id, "relance envoyée"))}
          />
        )}
        {vue === "tableau" && <TableauDeBord devis={presents} />}
        {vue === "journal" && <Journal devis={store.devis} recherche={recherche} onRecherche={setRecherche} />}
        {vue === "devis" && (
          <ListeDevis
            devis={store.devis}
            echeances={suite}
            today={today}
            recherche={recherche}
            onRecherche={setRecherche}
            onStatut={changerStatut}
            onRegler={regler}
            onSupprimer={(id) => faire(store.supprimer(id), id, "devis supprimé")}
          />
        )}
      </main>

      {fenetre === "devis" && (
        <FormulaireDevis
          numero={numeroSuivant(store.devis.map((d) => d.numero), today)}
          onAnnuler={() => setFenetre(null)}
          onValider={(d) => ajouter([d], `Devis ${d.numero} ajouté`)}
        />
      )}
      {fenetre === "import" && (
        <ImportDevis
          existants={store.devis}
          today={today}
          onImporter={(devis) => ajouter(devis, devis.length > 1 ? `${devis.length} devis importés` : "1 devis importé")}
          onFermer={() => setFenetre(null)}
        />
      )}

      <div role="status">
        {avis && (
          <p className="avis">
            {avis.texte}
            {avis.annuler && (
              <button
                onClick={() => {
                  avis.annuler!();
                  setAvis(null);
                }}
              >
                Annuler
              </button>
            )}
          </p>
        )}
      </div>
    </div>
  );
}
