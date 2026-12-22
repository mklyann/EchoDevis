import { Devis } from "../lib/types";
import { statistiques } from "../lib/stats";
import { formatMonth } from "../lib/dates";
import { formatEuros, formatPercent, pluriel } from "../lib/format";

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
        <strong>{s.signesApresRelance}</strong> devis signés après relance
      </span>
      <span>
        <strong>{formatEuros(s.montantApresRelance)}</strong> pour ces devis signés
      </span>
    </div>
  );
}

export default function TableauDeBord({ devis }: { devis: Devis[] }) {
  const s = statistiques(devis);
  const maxRelance = Math.max(...s.parRelance.map((x) => x.reponses), 1);

  const chiffres: [string, string, string][] = [
    ["Taux de réponse", formatPercent(s.tauxReponse), `sur ${s.total} devis`],
    ["Taux de signature", formatPercent(s.tauxSignature), `${formatEuros(s.montantSigne)} signés`],
    ["Encore en attente", formatEuros(s.montantEnAttente), `sur ${s.enAttente} devis`],
  ];

  return (
    <section className="tableau">
      <Rapport s={s} />

      <dl className="chiffres">
        {chiffres.map(([titre, valeur, detail]) => (
          <div key={titre}>
            <dt>{titre}</dt>
            <dd>
              <strong>{valeur}</strong> <span className="muted">{detail}</span>
            </dd>
          </div>
        ))}
      </dl>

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
                <span className="petit">{x.relances === 0 ? "Sans relance" : `Après ${pluriel(x.relances, "relance")}`}</span>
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
