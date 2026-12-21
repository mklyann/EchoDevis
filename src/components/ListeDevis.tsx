import { useState } from "react";
import { Devis, Reglages, STATUT_LABELS, STATUTS, Statut } from "../lib/types";
import { formatDate } from "../lib/dates";
import { formatEuros } from "../lib/format";
import { Echeance } from "../lib/relances";
import Menu from "./Menu";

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

const sansAccent = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

function arret(d: Devis) {
  if (d.desinscrit) return "Le client s'est désinscrit : plus de relance";
  if (d.consentement === false) return "Pas d'accord du client : jamais relancé";
  if (d.nePasRelancer) return "Relances arrêtées par vous";
  return "";
}

export default function ListeDevis({ devis, echeances, today, onStatut, onRegler, onSupprimer }: Props) {
  const [filtre, setFiltre] = useState<Statut | "tous">("tous");
  const [recherche, setRecherche] = useState("");
  const visibles = devis.filter(
    (d) =>
      (filtre === "tous" || d.statut === filtre) &&
      sansAccent(`${d.client.prenom} ${d.client.nom} ${d.numero} ${d.travaux}`).includes(sansAccent(recherche.trim())),
  );

  const prochaines = new Map(echeances.map((e) => [e.devis.id, e]));

  return (
    <section>
      <div className="barre filtres">
        <input
          type="search"
          aria-label="Rechercher un devis"
          placeholder="Client, numéro ou travaux"
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
        />
        <select aria-label="Filtrer par statut" value={filtre} onChange={(e) => setFiltre(e.target.value as Statut | "tous")}>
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
              <th>
                <span className="cache">Actions</span>
              </th>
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
                  <select aria-label={`Statut du devis ${d.numero}`} className={`statut ${d.statut}`} value={d.statut} onChange={(e) => onStatut(d.id, e.target.value as Statut)}>
                    {options}
                  </select>
                </td>
                <td data-label="">
                  <Menu titre="Gérer">
                    {d.statut === "en_attente" && !d.desinscrit && (
                      <button onClick={() => onRegler(d.id, { nePasRelancer: !d.nePasRelancer })}>
                        {d.nePasRelancer ? "Reprendre les relances" : "Ne pas relancer"}
                      </button>
                    )}
                    <button onClick={() => onRegler(d.id, { consentement: d.consentement === false })}>
                      {d.consentement === false ? "Le client a donné son accord" : "Retirer l'accord du client"}
                    </button>
                    <button
                      className="danger"
                      onClick={() => confirm(`Supprimer définitivement le devis ${d.numero} et ses relances ?`) && onSupprimer(d.id)}
                    >
                      Supprimer le devis
                    </button>
                  </Menu>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {visibles.length === 0 && <p className="vide">{devis.length ? "Aucun devis ne correspond à cette recherche." : "Aucun devis. Ajoutez le premier avec « Nouveau devis »."}</p>}
      </div>
    </section>
  );
}
