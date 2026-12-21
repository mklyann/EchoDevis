import { ReactNode } from "react";

export type Etape = { jour: string; titre: string; texte: string; message?: ReactNode; etat?: "reponse" | "annulee" };

const EXEMPLE: Etape[] = [
  { jour: "J0", titre: "Vous envoyez le devis", texte: "Chauffe-eau de Nadia Lopez, 1 640 €" },
  { jour: "J+1", titre: "Première relance", texte: "« Avez-vous pu consulter le devis ? »" },
  { jour: "J+3", titre: "Deuxième relance", texte: "« Si le montant ou le délai vous fait hésiter, dites-le-moi. »" },
  { jour: "J+4", titre: "Nadia répond", texte: "« C'est d'accord, vous pourriez passer la semaine prochaine ? »", etat: "reponse" },
  { jour: "J+7", titre: "Dernière relance", texte: "Annulée, Nadia a répondu.", etat: "annulee" },
];

export default function Sequence({ etapes = EXEMPLE }: { etapes?: Etape[] }) {
  return (
    <figure className="sequence">
      <ol>
        {etapes.map((e) => (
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
