import { useState } from "react";
import { AlerteEnvoyee, Devis } from "../lib/types";
import { todayIso } from "../lib/dates";
import { COLONNES, journal, journalCsv, ligne } from "../lib/journal";
import { correspond } from "../lib/recherche";
import Recherche, { SansResultat } from "./Recherche";

// Lignes affichées à la fois, ici et dans la liste des devis.
export const PAGE = 30;

type Props = { devis: Devis[]; alertesTest?: AlerteEnvoyee[]; recherche: string; onRecherche: (recherche: string) => void };

export default function Journal({ devis, alertesTest, recherche, onRecherche }: Props) {
  const [type, setType] = useState("tous");
  const [nombre, setNombre] = useState(PAGE);
  const entrees = journal(devis, alertesTest).filter((e) => (type === "tous" || e.type === type) && (e.devis ? correspond(e.devis, recherche) : !recherche.trim()));

  return (
    <section>
      <div className="barre filtres">
        <Recherche valeur={recherche} onChange={onRecherche} />
        <select aria-label="Filtrer le journal" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="tous">Tout le journal</option>
          <option value="envoi">Relances envoyées</option>
          <option value="arret">Relances arrêtées</option>
          <option value="desinscription">Désinscriptions</option>
          <option value="signature">Devis signés</option>
          <option value="echec">Envois en échec</option>
          <option value="alerte">Alertes reçues</option>
          <option value="suppression">Devis supprimés</option>
        </select>
        {entrees.length > 0 && (
          <a className="btn discret" href={`data:text/csv;charset=utf-8,${encodeURIComponent(journalCsv(entrees))}`} download={`journal-${todayIso()}.csv`}>
            Exporter en CSV
          </a>
        )}
      </div>
      <p className="muted">Du plus récent au plus ancien. Aucune relance n'est adressée à un client qui a répondu, qui s'est désinscrit ou qui n'a pas donné son accord.</p>
      {entrees.length === 0 && recherche.trim() ? (
        <SansResultat quoi={type === "tous" ? "Aucune ligne du journal" : "Aucune ligne de ce type"} recherche={recherche} onRecherche={onRecherche} />
      ) : entrees.length === 0 ? (
        <p className="vide">{devis.length ? "Rien à afficher pour ce choix." : "Le journal se remplit dès la première relance."}</p>
      ) : (
        <table className="empilable fiches journal">
          <thead>
            <tr>
              {COLONNES.map((c) => (
                <th key={c}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {entrees.slice(0, nombre).map((e) => (
              <tr key={e.cle} className={e.type}>
                {ligne(e).map((valeur, i) => (
                  <td key={COLONNES[i]} data-label={COLONNES[i]}>
                    {valeur}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {entrees.length > nombre && (
        <button className="btn discret suite" onClick={() => setNombre(nombre + PAGE)}>
          {`Afficher la suite (${entrees.length - nombre})`}
        </button>
      )}
    </section>
  );
}
