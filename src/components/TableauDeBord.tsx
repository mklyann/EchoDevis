import { Devis } from "../lib/types";
import { statistiques } from "../lib/stats";
import { formatMonth } from "../lib/dates";
import { formatEuros, formatPercent, pluriel } from "../lib/format";

export function Rapport({ s }: { s: ReturnType<typeof statistiques> }) {
  return (
    <div className="rapport">
      <span>
        <strong>{s.relances}</strong>{` devis relancés sur ${s.total}`}
      </span>{" "}
      <span>
        <strong>{s.reponsesApresRelance}</strong>{` réponses sur ${s.relances} devis relancés`}
      </span>{" "}
      <span>
        <strong>{s.signesApresRelance}</strong>{` signés sur ${s.relances} devis relancés`}
      </span>{" "}
      <span>
        <strong>{formatEuros(s.montantApresRelance)}</strong>{` pour ces ${s.signesApresRelance} devis signés`}
      </span>
    </div>
  );
}

export default function TableauDeBord({ devis }: { devis: Devis[] }) {
  const s = statistiques(devis);
  const maxRelance = Math.max(...s.parRelance.map((x) => x.reponses), 1);

  const chiffres: [string, string, string][] = [
    ["Taux de réponse", formatPercent(s.tauxReponse), `${pluriel(s.reponses, "réponse")} sur ${s.total} devis envoyés`],
    ["Taux de signature", formatPercent(s.tauxSignature), `${s.signes} signés sur ${s.total} devis envoyés, soit ${formatEuros(s.montantSigne)}`],
    ["Encore en attente", formatEuros(s.montantEnAttente), `pour ${s.enAttente} devis sans réponse`],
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
          <figcaption>Taux de réponse par mois d'envoi, réponses sur devis envoyés</figcaption>
          <div className="colonnes">
            {s.parMois.map((m) => {
              const taux = m.envoyes ? m.reponses / m.envoyes : 0;
              return (
                <div key={m.mois} className="colonne">
                  <span className="petit">{formatPercent(taux)}</span>{" "}
                  <div className="piste">
                    <div className="barre-v" style={{ height: `${taux * 100}%` }} />
                  </div>
                  <span className="muted petit">
                    {`${m.reponses} sur ${m.envoyes}`}
                  </span>{" "}
                  <span className="muted petit">{`${formatMonth(m.mois)} `}</span>
                </div>
              );
            })}
          </div>
          <p className="muted petit">Les derniers mois sont plus bas : une partie des clients n'a pas encore répondu.</p>
        </figure>

        <figure className="graphique">
          <figcaption>{`Relances reçues avant la réponse, sur ${pluriel(s.reponses, "réponse")}`}</figcaption>
          <div className="lignes">
            {s.parRelance.map((x) => (
              <div key={x.relances} className="ligne">
                <span className="petit">{x.relances === 0 ? "Sans relance" : `Après ${pluriel(x.relances, "relance")}`}</span>{" "}
                <div className="piste-h">
                  <div className="barre-h" style={{ width: `${(x.reponses / maxRelance) * 100}%` }} />
                </div>
                <span className="petit">
                  {`${x.reponses} sur ${s.reponses} `}
                </span>
              </div>
            ))}
          </div>
        </figure>
      </div>
    </section>
  );
}
