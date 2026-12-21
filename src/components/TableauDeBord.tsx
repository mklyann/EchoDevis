import { Devis } from "../lib/types";
import { statistiques } from "../lib/stats";
import { formatMonth } from "../lib/dates";
import { formatEuros, formatPercent } from "../lib/format";

export function Rapport({ s }: { s: ReturnType<typeof statistiques> }) {
  return (
    <div className="rapport">
      <span>
        <strong>{s.relances}</strong> devis relancés
      </span>
      <span>
        <strong>{s.reponsesApresRelance}</strong> réponses obtenues grâce à une relance
      </span>
      <span>
        <strong>{s.signesApresRelance}</strong> devis signés après relance, soit <strong>{formatEuros(s.montantApresRelance)}</strong>
      </span>
    </div>
  );
}

export default function TableauDeBord({ devis }: { devis: Devis[] }) {
  const s = statistiques(devis);
  const maxRelance = Math.max(...s.parRelance.map((x) => x.reponses), 1);

  const chiffres: [string, string, string][] = [
    ["Taux de réponse", formatPercent(s.tauxReponse), `sur ${s.total} devis envoyés`],
    ["Taux de signature", formatPercent(s.tauxSignature), `${formatEuros(s.montantSigne)} signés`],
    ["Réponses après relance", formatPercent(s.partApresRelance), "des réponses arrivent après au moins une relance"],
    ["Délai moyen de réponse", `${Math.round(s.delaiMoyen)} j`, "entre l'envoi et la réponse"],
    ["En attente", String(s.enAttente), `${formatEuros(s.montantEnAttente)} en jeu`],
  ];

  return (
    <section className="tableau">
      <Rapport s={s} />

      <div className="chiffres">
        {chiffres.map(([titre, valeur, detail]) => (
          <div key={titre} className="chiffre">
            <span className="muted petit">{titre}</span>
            <strong>{valeur}</strong>
            <span className="muted petit">{detail}</span>
          </div>
        ))}
      </div>

      <div className="graphiques">
        <figure className="graphique">
          <figcaption>Taux de réponse par mois d'envoi</figcaption>
          <div className="colonnes">
            {s.parMois.map((m) => {
              const taux = m.envoyes ? m.reponses / m.envoyes : 0;
              return (
                <div key={m.mois} className="colonne" title={`${m.reponses} réponses sur ${m.envoyes} devis`}>
                  <span className="petit">{formatPercent(taux)}</span>
                  <div className="piste">
                    <div className="barre-v" style={{ height: `${taux * 100}%` }} />
                  </div>
                  <span className="muted petit">{formatMonth(m.mois)}</span>
                </div>
              );
            })}
          </div>
          <p className="muted petit">Les derniers mois sont plus bas : une partie des clients n'a pas encore répondu.</p>
        </figure>

        <figure className="graphique">
          <figcaption>Nombre de relances avant la réponse</figcaption>
          <div className="lignes">
            {s.parRelance.map((x) => (
              <div key={x.relances} className="ligne">
                <span className="petit">{x.relances === 0 ? "Sans relance" : `Après ${x.relances} relance${x.relances > 1 ? "s" : ""}`}</span>
                <div className="piste-h">
                  <div className="barre-h" style={{ width: `${(x.reponses / maxRelance) * 100}%` }} />
                </div>
                <span className="petit">{x.reponses}</span>
              </div>
            ))}
          </div>
        </figure>
      </div>
    </section>
  );
}
