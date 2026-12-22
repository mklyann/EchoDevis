import { useState } from "react";
import { Devis, Reglages, STATUT_LABELS, STATUTS, Statut } from "../lib/types";
import { formatDate } from "../lib/dates";
import { formatEuros, nomClient } from "../lib/format";
import { Echeance, cleClient, clientsDesinscrits } from "../lib/relances";
import { arret, aUnHistorique } from "../lib/journal";
import { lienSignature } from "../lib/modeles";
import { verifierPdf } from "../lib/lirePdf";
import { correspond } from "../lib/recherche";
import { useConfirmation } from "./Confirmation";
import Menu from "./Menu";
import Recherche from "./Recherche";

const options = STATUTS.map((s) => (
  <option key={s} value={s}>
    {STATUT_LABELS[s]}
  </option>
));

type Props = {
  devis: Devis[];
  echeances: Echeance[];
  today: string;
  recherche: string;
  onRecherche: (recherche: string) => void;
  onStatut: (id: string, statut: Statut) => void;
  onRegler: (id: string, reglages: Reglages) => void;
  onSupprimer: (id: string) => void;
  onJoindre?: (id: string, fichier: File) => void;
  onLirePdf?: (id: string) => Promise<string | null>;
};

export default function ListeDevis({ devis, echeances, today, recherche, onRecherche, onStatut, onRegler, onSupprimer, onJoindre, onLirePdf }: Props) {
  const [filtre, setFiltre] = useState<Statut | "tous">("tous");
  const { fenetre, confirmer } = useConfirmation();
  const [erreur, setErreur] = useState("");

  function joindre(id: string) {
    const champ = Object.assign(document.createElement("input"), { type: "file", accept: ".pdf,application/pdf" });
    champ.onchange = () => {
      const fichier = champ.files?.[0];
      setErreur("");
      if (fichier) verifierPdf(fichier).then(() => onJoindre!(id, fichier), (e: Error) => setErreur(e.message));
    };
    champ.click();
  }

  async function lire(id: string) {
    // La fenêtre s'ouvre avant l'attente, sinon le navigateur la bloque.
    const onglet = open("", "_blank");
    const url = await onLirePdf!(id);
    if (url && onglet) onglet.location.href = url;
    else {
      onglet?.close();
      setErreur("Le PDF ne s'ouvre pas. Autorisez les fenêtres de ce site, puis réessayez.");
    }
  }
  // Les devis supprimés ne comptent plus que pour les refus : un client désinscrit le reste.
  const visibles = devis.filter((d) => !d.supprimeLe && (filtre === "tous" || d.statut === filtre) && correspond(d, recherche));
  const desinscrits = clientsDesinscrits(devis);

  const prochaines = new Map(echeances.map((e) => [e.devis.id, e]));

  return (
    <section>
      <div className="barre filtres">
        <Recherche valeur={recherche} onChange={onRecherche} />
        <select aria-label="Filtrer par statut" value={filtre} onChange={(e) => setFiltre(e.target.value as Statut | "tous")}>
          <option value="tous">Tous les statuts</option>
          {options}
        </select>
      </div>

      <div role="alert">{erreur && <p className="erreur">{erreur}</p>}</div>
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
                <td className="muted nombre" data-label="Devis">
                  {d.numero}
                  {d.document && <div className="petit">PDF joint</div>}
                </td>
                <td data-label="Client">
                  {nomClient(d)}
                  <div className="muted petit">{d.client.ville}</div>
                  {arret(d, desinscrits) && <div className="sans-accord petit">{arret(d, desinscrits)}</div>}
                </td>
                <td data-label="Travaux">{d.travaux}</td>
                <td className="nombre" data-label="Montant">{formatEuros(d.montant)}</td>
                <td data-label="Envoyé le">{formatDate(d.dateEnvoi)}</td>
                <td data-label="Relances">
                  {d.relances.length} sur 3
                  {prochaines.has(d.id) && (
                    <div className="petit muted">
                      {prochaines.get(d.id)!.prevue === today ? "Prochaine : aujourd'hui" : `Prochaine le ${formatDate(prochaines.get(d.id)!.prevue)}`}
                      {prochaines.get(d.id)!.decalee && ", décalée : une relance par jour et par client"}
                    </div>
                  )}
                </td>
                <td data-label="Statut">
                  <select aria-label={`Statut du devis ${d.numero}`} className={`statut ${d.statut}`} value={d.statut} onChange={(e) => onStatut(d.id, e.target.value as Statut)}>
                    {d.signature ? options.filter((o) => o.key !== "en_attente") : options}
                  </select>
                  {d.signature && <div className="petit muted">Signé en ligne par {d.signature.signataire}</div>}
                </td>
                <td data-label="">
                  <Menu titre="Gérer">
                    {d.statut === "en_attente" && !d.desinscrit && !desinscrits.has(cleClient(d)) && (
                      <button onClick={() => onRegler(d.id, { nePasRelancer: !d.nePasRelancer })}>
                        {d.nePasRelancer ? "Reprendre les relances" : "Ne pas relancer"}
                      </button>
                    )}
                    <button onClick={() => onRegler(d.id, { consentement: d.consentement === false })}>
                      {d.consentement === false ? "Le client a donné son accord" : "Retirer l'accord du client"}
                    </button>
                    {d.document && onLirePdf && <button onClick={() => lire(d.id)}>Voir le PDF</button>}
                    {onJoindre && !d.signature && <button onClick={() => joindre(d.id)}>{d.document ? "Remplacer le PDF" : "Joindre le PDF"}</button>}
                    {d.signable && (
                      <a href={lienSignature(d.id)} target="_blank" rel="noreferrer">
                        Ouvrir la page de signature
                      </a>
                    )}
                    <button
                      className="danger"
                      onClick={() =>
                        confirmer({
                          titre: `Supprimer le devis ${d.numero} ?`,
                          texte: `Le devis de ${nomClient(d)} disparaît de vos listes et du tableau de bord, et ses prochaines relances sont annulées. ${
                            aUnHistorique(d) ? "Ce qui a déjà été envoyé reste dans le journal." : "Rien n'a encore été envoyé : il est effacé en entier."
                          } Cette action est définitive.`,
                          action: "Supprimer le devis",
                          onConfirmer: () => onSupprimer(d.id),
                        })
                      }
                    >
                      Supprimer le devis
                    </button>
                  </Menu>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {visibles.length === 0 && <p className="vide">{devis.some((d) => !d.supprimeLe) ? "Aucun devis ne correspond à cette recherche." : "Aucun devis. Ajoutez le premier avec « Nouveau devis », ou importez un PDF ou un fichier CSV."}</p>}
      </div>
      {fenetre}
    </section>
  );
}
