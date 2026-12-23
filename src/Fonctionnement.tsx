import { PLAFOND_JOUR } from "./lib/relances";
import { ReactNode } from "react";
import Capture from "./components/Capture";
import { ALire } from "./components/Cartes";
import Icone, { NomIcone } from "./components/Icone";
import Page from "./components/Page";

const INTEGRATIONS: [string, string, string][] = [
  ["Envoi des e-mails", "La démo n'envoie aucun e-mail. Dans l'application connectée, envoi après validation ou automatique chaque matin, réponses renvoyées vers sa boîte.", "Lecture des réponses via les API Gmail et Microsoft Graph, pour arrêter la séquence sans clic."],
  ["Logiciels de devis (Obat, Tolteck, Axonaut)", "Saisie à la main, import d'un devis en PDF ou d'un fichier CSV.", "Import direct, sans passer par un fichier."],
  ["CRM (HubSpot, Pipedrive)", "Non branché.", "Mise à jour du statut de l'affaire quand le devis est signé."],
  ["Rédaction (API Claude)", "En place, côté serveur. Sans clé API, l'outil utilise ses propres modèles de message.", ""],
];

const PARCOURS: [string, ReactNode, NomIcone][] = [
  ["Dépôt", "Saisie à la main, import d'un devis en PDF ou d'un fichier CSV.", "depot"],
  ["Lecture", "L'import PDF lit le texte du fichier, pas une photo ni un scan. L'artisan vérifie chaque information avant d'enregistrer.", "lecture"],
  [
    "Relances",
    <>
      <a href="/guides">Trois relances</a> au maximum (J+1, J+3, J+7), puis le devis est classé.
    </>,
    "courrier",
  ],
  [
    "Réponse",
    <>
      La séquence s'arrête dès que l'artisan signale la réponse du client, quelle qu'elle soit, ou dès que{" "}
      <a href="/confiance#comment-le-client-arrete">le client se désinscrit</a>.
    </>,
    "reponse",
  ],
  [
    "Signature",
    <>
      <a href="/confiance#la-signature-en-ligne-encore-a-l-essai">La signature en ligne</a> est à l'essai : elle ne s'ouvre que pour un devis que
      l'entreprise s'adresse à elle-même.
    </>,
    "signature",
  ],
];

export default function Fonctionnement() {
  return (
    <Page
      chemin="/fonctionnement"
      surtitre="Fonctionnement"
      icone="courrier"
      titre="Fonctionnement et données"
      phrase="Calendrier des relances, intégrations, données et limites actuelles d'ÉchoDevis, y compris ce que l'outil ne fait pas encore."
      visuel={<Capture nom="demo">La démo, avec des données fictives</Capture>}
      sommaire={[
        ["parcours", "Le parcours d'un devis"],
        ["cadre-legal", "Cadre légal"],
        ["integrations", "Intégrations"],
        ["donnees", "Données"],
        ["limites", "Limites actuelles"],
      ]}
    >
      <section>
        <h2 id="parcours">Le parcours d'un devis</h2>
        <ol className="parcours">
          {PARCOURS.map(([titre, texte, icone]) => (
            <li key={titre} className="bloc">
              <Icone nom={icone} />
              <h3>{titre}</h3>
              <p>{texte}</p>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <article className="bloc" id="cadre-legal">
          <Icone nom="bouclier" />
          <h2>Cadre légal</h2>
          <ul>
            <li>Les relances ne concernent que des clients qui ont eux-mêmes demandé un devis, jamais une liste de contacts achetée.</li>
            <li>Trois relances au maximum (J+1, J+3, J+7), puis le devis est classé. Un client reçoit une relance par jour au plus, même s'il a plusieurs devis.</li>
            <li>La séquence s'arrête dès que l'artisan signale la réponse du client, quelle qu'elle soit, ou dès que le client se désinscrit.</li>
            <li>Chaque message se termine par un lien personnel. Le client confirme, puis ne reçoit plus rien au sujet de ce devis, ou plus rien du tout de cette entreprise, au choix.</li>
            <li>Un devis enregistré sans l'accord du client n'est jamais relancé.</li>
            <li>Pour les particuliers, l'accord pour être recontacté par e-mail doit être recueilli au moment de la demande de devis. Les mentions sont à faire valider par un juriste avant un usage réel.</li>
          </ul>
        </article>
      </section>

      <section>
        <h2 id="integrations">Intégrations</h2>
        <div className="table-conteneur">
          <table className="empilable">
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
                  <td data-label="Outil">{outil}</td>
                  <td data-label="Dans la démo">{demo}</td>
                  <td className="muted" data-label="Prévu">{prevu}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <article className="bloc" id="donnees">
          <Icone nom="donnees" />
          <h2>Données</h2>
          <p>
            Dans la démo, les devis restent dans le navigateur. Dans l'application connectée, ils sont stockés dans une base PostgreSQL
            (Supabase) hébergée en Europe, et des règles d'accès en base font que chaque entreprise ne voit que ses propres devis ; supprimer
            un compte supprime toutes ses données. Pour rédiger une relance, seuls le prénom, le nom, la ville, les travaux, le montant et la
            date du devis sont transmis à l'API Claude, jamais l'adresse e-mail.
          </p>
        </article>
      </section>

      <section>
        <div className="limites" id="limites">
          <Icone nom="limite" />
          <h2>Limites actuelles</h2>
          <ul>
            <li>Les réponses des clients ne sont pas lues automatiquement : l'artisan indique lui-même qu'un client a répondu, ce qui arrête la séquence. Une désinscription, elle, l'arrête toute seule et l'artisan reçoit une alerte par e-mail, qu'il peut couper.</li>
            <li>Le journal montre les envois refusés par le service d'envoi, pas encore les adresses qui rejettent le message ensuite.</li>
            <li>{`L'envoi par ÉchoDevis demande un domaine vérifié et s'arrête à ${PLAFOND_JOUR}\u00a0relances par jour et par entreprise. Les relances par SMS ne sont pas prévues dans cette version.`}</li>
            <li>L'import PDF lit le texte du fichier, pas une photo ni un scan. L'artisan vérifie chaque information avant d'enregistrer.</li>
            <li>La signature en ligne est à l'essai : elle ne s'ouvre que pour un devis que l'entreprise s'adresse à elle-même, en attendant l'avis d'un juriste.</li>
            <li>Un compte correspond à une entreprise, sauf pour les agences, qui en gèrent 5 au plus pendant le test. Pas encore de gestion d'équipe, ni d'accès séparé pour les clients d'une agence.</li>
            <li>Les chiffres du tableau de bord viennent de données fictives : ils montrent le calcul, pas un résultat mesuré chez un client.</li>
          </ul>
        </div>
      </section>

      <ALire liens={["/confiance", "/tarifs", "/guides"]} />
    </Page>
  );
}
