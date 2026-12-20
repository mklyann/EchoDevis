import { useState } from "react";
import { Devis, STATUT_LABELS, STATUTS, Statut } from "../lib/types";
import { formatDate } from "../lib/dates";
import { formatEuros } from "../lib/format";
import { prochaineAction } from "../lib/relances";

type Props = {
  devis: Devis[];
  today: string;
  onStatut: (id: string, statut: Statut) => void;
};

export default function ListeDevis({ devis, today, onStatut }: Props) {
  const [filtre, setFiltre] = useState<Statut | "tous">("tous");
  const visibles = devis.filter((d) => filtre === "tous" || d.statut === filtre);

  return (
    <section>
      <div className="barre">
        <select value={filtre} onChange={(e) => setFiltre(e.target.value as Statut | "tous")}>
          <option value="tous">Tous les statuts</option>
          {STATUTS.map((s) => (
            <option key={s} value={s}>
              {STATUT_LABELS[s]}
            </option>
          ))}
        </select>
      </div>

      <div className="table-conteneur">
        <table>
          <thead>
            <tr>
              <th>Devis</th>
              <th>Client</th>
              <th>Travaux</th>
              <th className="nombre">Montant</th>
              <th>Envoyé le</th>
              <th>Relances</th>
              <th>Statut</th>
            </tr>
          </thead>
          <tbody>
            {visibles.map((d) => (
              <tr key={d.id}>
                <td className="muted nombre">{d.numero}</td>
                <td>
                  {d.client.prenom} {d.client.nom}
                  <div className="muted petit">{d.client.ville}</div>
                </td>
                <td>{d.travaux}</td>
                <td className="nombre">{formatEuros(d.montant)}</td>
                <td>{formatDate(d.dateEnvoi)}</td>
                <td>
                  {d.relances.length}
                  {prochaineAction(d, today) && <span className="point" title="Action à faire" />}
                </td>
                <td>
                  <select className={`statut ${d.statut}`} value={d.statut} onChange={(e) => onStatut(d.id, e.target.value as Statut)}>
                    {STATUTS.map((s) => (
                      <option key={s} value={s}>
                        {STATUT_LABELS[s]}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {visibles.length === 0 && <p className="vide">Aucun devis.</p>}
      </div>
    </section>
  );
}
