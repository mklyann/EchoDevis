const ETAPES: [string, string, string, string?][] = [
  ["J0", "Vous envoyez le devis", "Chauffe-eau de Nadia Lopez, 1 640 €"],
  ["J+1", "Première relance", "« Avez-vous pu consulter le devis ? »"],
  ["J+3", "Deuxième relance", "« Si le montant ou le délai vous fait hésiter, dites-le-moi. »"],
  ["J+4", "Nadia répond", "« C'est d'accord, vous pourriez passer la semaine prochaine ? »", "reponse"],
  ["J+7", "Dernière relance", "Annulée, Nadia a répondu.", "annulee"],
];

export default function Sequence() {
  return (
    <figure className="sequence">
      <ol>
        {ETAPES.map(([jour, titre, texte, etat]) => (
          <li key={jour} className={etat}>
            <span className="jour">{jour}</span>
            <div>
              <strong>{titre}</strong>
              <p>{texte}</p>
            </div>
          </li>
        ))}
      </ol>
      <figcaption>Exemple fictif</figcaption>
    </figure>
  );
}
