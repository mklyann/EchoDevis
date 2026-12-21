const INTEGRATIONS: [string, string, string][] = [
  ["Boîte mail (Gmail, Outlook)", "Le brouillon s'ouvre dans la messagerie de l'artisan, qui l'envoie lui-même.", "Envoi automatique et lecture des réponses via les API Gmail et Microsoft Graph."],
  ["Logiciels de devis (Obat, Tolteck, Axonaut)", "Saisie des devis à la main.", "Import des devis envoyés par export CSV ou API."],
  ["CRM (HubSpot, Pipedrive)", "Non branché.", "Mise à jour du statut de l'affaire quand le devis est signé."],
  ["Rédaction (API Claude)", "En place, côté serveur. Sans clé API, l'outil utilise ses propres modèles de message.", ""],
];

export default function Cadre() {
  return (
    <section className="cadre">
      <article>
        <h2>Cadre légal</h2>
        <ul>
          <li>Les relances ne concernent que des clients qui ont eux-mêmes demandé un devis, jamais une liste de contacts achetée.</li>
          <li>Trois relances au maximum (J+1, J+3, J+7), puis le devis est classé.</li>
          <li>La séquence s'arrête dès que le client répond, qu'il accepte ou refuse.</li>
          <li>Chaque message rappelle comment ne plus être relancé : une réponse « stop » suffit.</li>
          <li>Pour les particuliers, l'accord pour être recontacté par e-mail doit être recueilli au moment de la demande de devis. Les mentions sont à faire valider par un juriste avant un usage réel.</li>
        </ul>
      </article>

      <article>
        <h2>Intégrations</h2>
        <div className="table-conteneur">
          <table>
            <thead>
              <tr>
                <th>Outil</th>
                <th>Dans la démo</th>
                <th>Prévu</th>
              </tr>
            </thead>
            <tbody>
              {INTEGRATIONS.map(([outil, demo, prevu]) => (
                <tr key={outil}>
                  <td>{outil}</td>
                  <td>{demo}</td>
                  <td className="muted">{prevu}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>

      <article>
        <h2>Données</h2>
        <p>
          Les devis restent dans le navigateur de l'utilisateur : rien n'est stocké sur un serveur. Pour rédiger une relance, seuls le
          prénom, le nom, la ville, les travaux, le montant et la date du devis sont transmis à l'API Claude, jamais l'adresse e-mail.
          Le bouton « Réinitialiser » efface toutes les données saisies.
        </p>
      </article>

      <article>
        <h2>Limites actuelles</h2>
        <ul>
          <li>Les réponses des clients ne sont pas lues automatiquement : l'artisan indique lui-même qu'un client a répondu, ce qui arrête la séquence.</li>
          <li>Les e-mails ne partent pas tout seuls, et les relances par SMS ne sont pas prévues dans cette version.</li>
          <li>Il n'y a ni comptes ni partage entre plusieurs postes, puisque tout est stocké dans le navigateur.</li>
          <li>Les chiffres du tableau de bord viennent de données fictives : ils montrent le calcul, pas un résultat mesuré chez un client.</li>
        </ul>
      </article>
    </section>
  );
}
