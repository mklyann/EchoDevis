import { formatEuros } from "../lib/format";
import { relancesAvantReponse, statistiques } from "../lib/stats";
import { Devis, aRepondu } from "../lib/types";

// L'écho de la frise : un anneau quand le client répond après une relance, un second quand il signe.
function niveau(d: Devis) {
  if (!d.relances.length) return 0;
  if (!aRepondu(d.statut) || !relancesAvantReponse(d)) return 1;
  return d.statut === "accepte" ? 3 : 2;
}

// Un cercle par devis de la démo, à la place d'un bandeau de chiffres.
export default function Champ({ devis }: { devis: Devis[] }) {
  const s = statistiques(devis);
  const legende = [
    `${s.total - s.relances} devis sans relance`,
    `${s.relances - s.reponsesApresRelance} relancés, sans réponse`,
    `${s.reponsesApresRelance - s.signesApresRelance} relancés, puis une réponse`,
    `${s.signesApresRelance} relancés, puis signés, pour ${formatEuros(s.montantApresRelance)}`,
  ];

  return (
    <section className="bande champ">
      <h2>Ce que les relances rapportent</h2>
      <p>
        {`Un cercle par devis. Ce sont les ${s.total} devis fictifs de la démo : ils montrent le calcul, pas un résultat mesuré chez un client.`}
      </p>
      <div className="cercles" role="img" aria-label={`Les ${s.total} devis de la démo : ${legende.join(" ; ")}.`}>
        {devis.map(niveau).sort((a, b) => b - a).map((n, i) => (
          <i key={i} className={`n${n}`} />
        ))}
      </div>
      <ul>
        {legende.map((texte, n) => (
          <li key={texte}>
            <i className={`n${n}`} aria-hidden="true" />
            {texte}
          </li>
        )).reverse()}
      </ul>
      <p>
        <a href="/demo?vue=tableau">Ouvrir le tableau de bord de la démo</a>
      </p>
    </section>
  );
}
