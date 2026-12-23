import { useState } from "react";
import { Devis, Reglages, STATUT_LABELS, STATUTS, Statut } from "../lib/types";
import { formatDate } from "../lib/dates";
import { formatEuros, nomClient, nomPropre, pluriel, villePropre } from "../lib/format";
import { Echeance, cleClient, clientsDesinscrits } from "../lib/relances";
import { arret, dateDesinscription } from "../lib/journal";
import { lienSignature } from "../lib/modeles";
import { verifierPdf } from "../lib/lirePdf";
import { correspond } from "../lib/recherche";
import { useConfirmation } from "./Confirmation";
import Menu from "./Menu";
import { PAGE } from "./Journal";
import Recherche, { SansResultat } from "./Recherche";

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
  onValider: (numero: string) => void;
  onJoindre?: (id: string, fichier: File) => void;
  onLirePdf?: (id: string) => Promise<string | null>;
};

export default function ListeDevis({ devis, echeances, today, recherche, onRecherche, onStatut, onRegler, onSupprimer, onValider, onJoindre, onLirePdf }: Props) {
  const [filtre, setFiltre] = useState<Statut | "tous">("tous");
  const { fenetre, confirmer } = useConfirmation();
  const [erreur, setErreur] = useState("");
  const [nombre, setNombre] = useState(PAGE);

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
  const dues = echeances.filter((e) => e.prevue <= today).length;
  const suivante = echeances.map((e) => e.prevue).filter((p) => p > today).sort()[0];

  // Les gestes courants : à portée de doigt sur les fiches du mobile, dans « Gérer » sur grand écran.
  const courantes = (d: Devis) => (
    <>
      {prochaines.has(d.id) && prochaines.get(d.id)!.prevue <= today && <button onClick={() => onValider(d.numero)}>Relire la relance</button>}
      {d.signable && (
        <a href={lienSignature(d.id)} target="_blank" rel="noreferrer">
          Page de signature
        </a>
      )}
      {d.statut === "en_attente" && !d.desinscrit && !desinscrits.has(cleClient(d)) && (
        <button onClick={() => onRegler(d.id, { nePasRelancer: !d.nePasRelancer })}>{d.nePasRelancer ? "Reprendre les relances" : "Ne pas relancer"}</button>
      )}
    </>
  );

  return (
    <section>
      <div className="barre filtres">
        <Recherche valeur={recherche} onChange={onRecherche} />
        <select aria-label="Filtrer par statut" value={filtre} onChange={(e) => setFiltre(e.target.value as Statut | "tous")}>
          <option value="tous">Tous les statuts</option>
          {options}
        </select>
      </div>

      <p className="muted petit compte-devis">
        {`${visibles.length} devis. ${pluriel(dues, "relance")} à faire aujourd'hui`}{suivante && `, prochaine échéance le ${formatDate(suivante)}`}.
      </p>
      <div role="alert">{erreur && <p className="erreur">{erreur}</p>}</div>
      <div className="table-conteneur">
        <table className="empilable liste-devis">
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
            {visibles.slice(0, nombre).map((d) => (
              <tr key={d.id}>
                <td className="muted nombre" data-label="Devis">
                  {d.numero}{" "}
                  {d.document && <div className="petit">PDF joint</div>}
                </td>
                <td data-label="Client">
                  {`${nomClient(d)} `}
                  <div className="muted petit">{villePropre(d.client.ville)}</div>{" "}
                  {arret(d, desinscrits) && <div className="sans-accord petit">{arret(d, desinscrits)}</div>}
                </td>
                <td data-label="Travaux">{d.travaux}</td>
                <td className="nombre" data-label="Montant">{formatEuros(d.montant)}</td>
                <td data-label="Envoyé le">{formatDate(d.dateEnvoi)}</td>
                <td data-label="Relances">
                  {`${d.relances.length} sur 3 `}
                  {prochaines.has(d.id) && (
                    <div className="petit muted">
                      {prochaines.get(d.id)!.prevue === today ? "Prochaine : aujourd'hui" : `Prochaine le ${formatDate(prochaines.get(d.id)!.prevue)}`}
                      {prochaines.get(d.id)!.decalee && ", décalée : une relance par jour et par client"}
                    </div>
                  )}
                  {!prochaines.has(d.id) && <div className="petit muted">Aucune relance prévue</div>}
                </td>
                <td data-label="Statut">
                  <select aria-label={`Statut du devis ${d.numero}`} className={`statut ${d.statut}`} value={d.statut} onChange={(e) => onStatut(d.id, e.target.value as Statut)}>
                    {d.signature ? options.filter((o) => o.key !== "en_attente") : options}
                  </select>
                  {d.signature && <div className="petit muted">Signé en ligne par {nomPropre(d.signature.signataire)}</div>}
                  {d.signature && d.desinscrit && dateDesinscription(d) && (
                    <div className="petit muted">Désinscrit {Date.parse(dateDesinscription(d)!) < Date.parse(d.signature.signeLe) ? "avant" : "après"} la signature</div>
                  )}
                </td>
                <td data-label="">
                  <div className="courantes">{courantes(d)}</div>
                  <Menu titre="Gérer">
                    <div className="courantes-menu">{courantes(d)}</div>
                    <button onClick={() => onRegler(d.id, { consentement: d.consentement === false })}>
                      {d.consentement === false ? "Le client a donné son accord" : "Retirer l'accord du client"}
                    </button>
                    {d.document && onLirePdf && <button onClick={() => lire(d.id)}>Voir le PDF</button>}
                    {onJoindre && !d.signature && <button onClick={() => joindre(d.id)}>{d.document ? "Remplacer le PDF" : "Joindre le PDF"}</button>}
                    <button
                      className="danger"
                      onClick={() =>
                        confirmer({
                          titre: `Supprimer le devis ${d.numero} ?`,
                          texte: `Le devis de ${nomClient(d)} disparaît de vos listes et du tableau de bord, et ses prochaines relances sont annulées. Sa trace reste dans le journal. Cette action est définitive.`,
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
        {visibles.length === 0 && recherche.trim() && (
          <SansResultat quoi={filtre === "tous" ? "Aucun devis" : "Aucun devis avec ce statut"} recherche={recherche} onRecherche={onRecherche} />
        )}
        {visibles.length === 0 && !recherche.trim() && <p className="vide">{devis.some((d) => !d.supprimeLe) ? "Aucun devis avec ce statut." : "Aucun devis. Ajoutez le premier avec « Nouveau devis », ou importez un PDF ou un fichier CSV."}</p>}
      </div>
      {visibles.length > nombre && (
        <button className="btn discret suite" onClick={() => setNombre(nombre + PAGE)}>
          {`Afficher la suite (${visibles.length - nombre})`}
        </button>
      )}
      {fenetre}
    </section>
  );
}
