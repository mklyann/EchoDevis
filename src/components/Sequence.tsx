import { ReactNode } from "react";

export type Etape = { jour: string; titre: string; texte: string; message?: ReactNode; etat?: "reponse" | "annulee" };

const EXEMPLE: Etape[] = [
  { jour: "J0", titre: "Vous envoyez le devis", texte: "Chauffe-eau de Nadia Lopez, 1\u00a0640\u00a0€" },
  { jour: "J+1", titre: "Première relance", texte: "«\u00a0Avez-vous pu consulter le devis\u00a0?\u00a0»" },
  { jour: "J+3", titre: "Deuxième relance", texte: "«\u00a0Si le montant ou le délai vous fait hésiter, dites-le-moi.\u00a0»" },
  { jour: "J+4", titre: "Nadia répond", texte: "«\u00a0C'est d'accord, vous pourriez passer la semaine prochaine\u00a0?\u00a0»", etat: "reponse" },
  { jour: "J+7", titre: "Dernière relance", texte: "Annulée, Nadia a répondu.", etat: "annulee" },
];

// Sans étapes : la frise de l'accueil, posée sur une échelle de huit jours.
export default function Sequence({ etapes }: { etapes?: Etape[] }) {
  return (
    <figure className={etapes ? "sequence" : "sequence semaine"}>
      {/* La frise défile sur mobile : elle doit se parcourir aussi au clavier. */}
      <ol tabIndex={etapes ? undefined : 0}>
        {(etapes ?? EXEMPLE).map((e) => (
          <li key={e.jour} className={e.etat}>
            <span className="jour">{e.jour}</span>
            <div>
              <strong>{e.titre}</strong>
              <p>{e.texte}</p>
              {e.message && (
                <details>
                  <summary>Lire le message</summary>
                  <blockquote>{e.message}</blockquote>
                </details>
              )}
            </div>
          </li>
        ))}
      </ol>
      <figcaption>Exemple fictif</figcaption>
    </figure>
  );
}
