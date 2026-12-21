import { useState } from "react";
import { Devis, Reglages, STATUT_LABELS, STATUTS, Statut } from "../lib/types";
import { formatDate } from "../lib/dates";
import { formatEuros } from "../lib/format";
import { Echeance } from "../lib/relances";

const options = STATUTS.map((s) => (
  <option key={s} value={s}>
    {STATUT_LABELS[s]}
  </option>
));

type Props = {
  devis: Devis[];
  echeances: Echeance[];
  today: string;
  onStatut: (id: string, statut: Statut) => void;
  onRegler: (id: string, reglages: Reglages) => void;
  onSupprimer: (id: string) => void;
};

function arret(d: Devis) {
  if (d.desinscrit) return "Le client s'est désinscrit : plus de relance";
  if (d.consentement === false) return "Pas d'accord du client : jamais relancé";
  if (d.nePasRelancer) return "Relances arrêtées par vous";
  return "";
}

export default function ListeDevis({ devis, echeances, today, onStatut, onRegler, onSupprimer }: Props) {
  const [filtre, setFiltre] = useState<Statut | "tous">("tous");
  const visibles = devis.filter((d) => filtre === "tous" || d.statut === filtre);

  const prochaines = new Map(echeances.map((e) => [e.devis.id, e]));

  return (
    <section>
      <div className="barre">
        <select value={filtre} onChange={(e) => setFiltre(e.target.value as Statut | "tous")}>
          <option value="tous">Tous les statuts</option>
          {options}
        </select>
      </div>

      <div className="table-conteneur">
        <table className="empilable">
          <thead>
            <tr>
              <th>Devis</th>
              <th>Client</th>
              <th>Travaux</th>
              <th className="nombre">Montant</th>
              <th>Envoyé le</th>
              <th>Relances</th>
              <th>Statut</th>
              <th>Gestion</th>
            </tr>
          </thead>
          <tbody>
            {visibles.map((d) => (
              <tr key={d.id}>
                <td className="muted nombre" data-label="Devis">{d.numero}</td>
                <td data-label="Client">
                  {d.client.prenom} {d.client.nom}
                  <div className="muted petit">{d.client.ville}</div>
                  {arret(d) && <div className="sans-accord petit">{arret(d)}</div>}
                </td>
                <td data-label="Travaux">{d.travaux}</td>
                <td className="nombre" data-label="Montant">{formatEuros(d.montant)}</td>
                <td data-label="Envoyé le">{formatDate(d.dateEnvoi)}</td>
                <td data-label="Relances">
                  {d.relances.length} sur 3
                  {prochaines.has(d.id) && (
                    <div className="petit muted">
                      {prochaines.get(d.id)!.prevue === today ? "Prochaine : aujourd'hui" : `Prochaine le ${formatDate(prochaines.get(d.id)!.prevue)}`}
                    </div>
                  )}
                </td>
                <td data-label="Statut">
                  <select className={`statut ${d.statut}`} value={d.statut} onChange={(e) => onStatut(d.id, e.target.value as Statut)}>
                    {options}
                  </select>
                </td>
                <td data-label="Gestion">
                  <div className="gestion">
                    <label className="case">
                      <input
                        type="checkbox"
                        checked={d.consentement !== false}
                        onChange={(e) => onRegler(d.id, { consentement: e.target.checked })}
                      />
                      Accord du client
                    </label>
                    {d.statut === "en_attente" && !d.desinscrit && (
                      <button className="lien" onClick={() => onRegler(d.id, { nePasRelancer: !d.nePasRelancer })}>
                        {d.nePasRelancer ? "Reprendre les relances" : "Ne pas relancer"}
                      </button>
                    )}
                    <button
                      className="lien danger"
                      onClick={() => confirm(`Supprimer définitivement le devis ${d.numero} et ses relances ?`) && onSupprimer(d.id)}
                    >
                      Supprimer
                    </button>
                  </div>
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
