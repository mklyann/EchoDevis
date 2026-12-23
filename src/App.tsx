import { Dispatch, ReactNode, SetStateAction, useEffect, useState } from "react";
import { AlerteEnvoyee, Artisan, Brouillons, Devis, Reglages, Relance, STATUT_LABELS, Statut } from "./lib/types";
import { PLAFOND_JOUR, aTraiter, echeances, envoisDuJour } from "./lib/relances";
import { todayIso } from "./lib/dates";
import TableauDeBord from "./components/TableauDeBord";
import FileRelances from "./components/FileRelances";
import Journal from "./components/Journal";
import ListeDevis from "./components/ListeDevis";
import FormulaireDevis from "./components/FormulaireDevis";
import ImportDevis from "./components/ImportDevis";
import { nomClient } from "./lib/format";
import { numeroSuivant } from "./lib/importCsv";
import { estEssai } from "./lib/signature";
import { ChampsPdf } from "./lib/lirePdf";

const VUES = ["relances", "devis", "journal", "tableau"] as const;
type Vue = (typeof VUES)[number];
// Onglet et recherche à l'ouverture, pour un lien vers un devis précis.
export type Depart = { vue?: string | null; recherche?: string | null };

// Une écriture qui échoue renvoie false : l'interface n'annonce alors rien.
type Ecriture = void | Promise<boolean>;

export type Store = {
  devis: Devis[];
  // Sans devis : elles n'apparaissent que dans le journal.
  alertesTest?: AlerteEnvoyee[];
  // Les messages en cours, gardés d'un onglet à l'autre.
  brouillons: Brouillons;
  setBrouillons: Dispatch<SetStateAction<Brouillons>>;
  ajouter: (devis: Devis[]) => Ecriture;
  relancer: (id: string, relance: Relance) => Ecriture;
  annulerRelance: (id: string, date: string) => Ecriture;
  changerStatut: (id: string, statut: Statut, dateReponse?: string) => Ecriture;
  regler: (id: string, reglages: Reglages) => Ecriture;
  supprimer: (id: string) => Ecriture;
  // Le serveur envoie le message validé. Sans message, il le rédige lui-même : seulement avec l'envoi automatique.
  envoyer: (id: string, message?: Message) => Promise<Envoi>;
  envoiAuto: boolean;
  // PDF du devis, gardé dans l'espace connecté seulement.
  joindre?: (id: string, fichier: File) => Promise<boolean>;
  lirePdf?: (id: string) => Promise<string | null>;
  // Démo : fait comme si le plafond du jour était atteint, ou revient au vrai compte.
  plafondSimule?: boolean;
  simulerPlafond?: () => void;
};

export type Message = Pick<Relance, "objet" | "texte">;
// attente : secondes avant de pouvoir réessayer.
export type Envoi = { ok: boolean; texte: string; attente?: number };

type Avis = { texte: string; annuler?: () => Ecriture };

type Props = { store: Store; artisan: Artisan; entete: ReactNode; actions?: ReactNode; depart?: Depart; children?: ReactNode };

export default function App({ store, artisan, entete, actions, depart, children }: Props) {
  const [vue, setVue] = useState<Vue>(VUES.find((v) => v === depart?.vue) ?? "relances");
  const [fenetre, setFenetre] = useState<"devis" | "import" | null>(null);
  const [recherche, setRecherche] = useState(depart?.recherche ?? "");
  const [avis, setAvis] = useState<Avis | null>(null);
  const [pdf, setPdf] = useState<{ champs: ChampsPdf; fichier: File } | null>(null);
  const today = todayIso();
  const fermer = () => {
    setFenetre(null);
    setPdf(null);
  };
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

  async function envoyer(id: string, message?: Message) {
    const d = store.devis.find((x) => x.id === id)!;
    const { ok, texte } = await store.envoyer(id, message);
    setAvis({ texte: `${nomClient(d)} : ${texte}` });
    return ok;
  }

  async function joindre(id: string, fichier: File) {
    const ok = await store.joindre!(id, fichier);
    setAvis({ texte: ok ? "PDF joint au devis" : "Le devis est là, mais le PDF n'a pas été gardé. Réessayez avec « Gérer », « Joindre le PDF »." });
  }

  async function ajouter(devis: Devis[], texte: string) {
    if ((await store.ajouter(devis)) !== false) {
      setAvis({ texte });
      if (pdf && store.joindre) joindre(devis[0].id, pdf.fichier);
    }
    fermer();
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
    ["tableau", "Tableau de bord"],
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
            brouillons={store.brouillons}
            setBrouillons={store.setBrouillons}
            onRelance={(id, r) => faire(store.relancer(id, r), id, "relance marquée comme envoyée", () => store.annulerRelance(id, r.date))}
            onStatut={changerStatut}
            onArret={(id) => regler(id, { nePasRelancer: true })}
            envois={store.plafondSimule ? PLAFOND_JOUR : envoisDuJour(store.devis, today)}
            onSimulerPlafond={store.simulerPlafond}
            envoiAuto={store.envoiAuto}
            onEnvoi={envoyer}
          />
        )}
        {vue === "tableau" && presents.some(estEssai) && <p className="muted">Les devis d'essai ne comptent pas dans ces chiffres, même signés.</p>}
        {vue === "tableau" && <TableauDeBord devis={presents.filter((d) => !estEssai(d))} />}
        {vue === "journal" && <Journal devis={store.devis} alertesTest={store.alertesTest} recherche={recherche} onRecherche={setRecherche} />}
        {vue === "devis" && (
          <ListeDevis
            devis={store.devis}
            echeances={suite}
            today={today}
            recherche={recherche}
            onRecherche={setRecherche}
            onStatut={changerStatut}
            onRegler={regler}
            onValider={(numero) => {
              setRecherche(numero);
              setVue("relances");
              scrollTo(0, 0);
            }}
            onJoindre={store.joindre && joindre}
            onLirePdf={store.lirePdf}
            onSupprimer={(id) => faire(store.supprimer(id), id, "devis supprimé")}
          />
        )}
      </main>

      {fenetre === "devis" && (
        <FormulaireDevis
          numero={numeroSuivant(store.devis.map((d) => d.numero), today)}
          existants={store.devis}
          lus={pdf ? { champs: pdf.champs, nom: pdf.fichier.name } : undefined}
          onAnnuler={fermer}
          onValider={(d) => ajouter([d], `Devis ${d.numero} ajouté`)}
        />
      )}
      {fenetre === "import" && (
        <ImportDevis
          existants={store.devis}
          today={today}
          onImporter={(devis) => ajouter(devis, devis.length > 1 ? `${devis.length} devis importés` : "1 devis importé")}
          onPdf={(champs, fichier) => {
            setPdf({ champs, fichier });
            setFenetre("devis");
          }}
          onFermer={fermer}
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
