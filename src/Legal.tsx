import Cadre from "./components/Cadre";
import PiedDePage from "./components/PiedDePage";

const MENTIONS = (
  <>
    <h1>Mentions légales</h1>
    <h2>Éditeur</h2>
    <p>
      ÉchoDevis est un projet personnel de Yann Moukoulou, édité à titre non professionnel. Contact :{" "}
      <a href="mailto:yannmoukoulou@yahoo.com">yannmoukoulou@yahoo.com</a>.
    </p>
    <h2>Hébergement</h2>
    <p>Site hébergé par Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis.</p>
    <p>Données de l'application connectée hébergées par Supabase Inc., dans une base située en Europe.</p>
    <h2>Statut</h2>
    <p>
      ÉchoDevis est en phase de test. La démo utilise uniquement des données fictives. Ces mentions et la politique de confidentialité
      seront revues avec un juriste avant tout usage commercial.
    </p>
  </>
);

const CONFIDENTIALITE = (
  <>
    <h1>Confidentialité</h1>
    <h2>La démo</h2>
    <p>La démo ne demande aucun compte. Les devis que vous y ajoutez restent dans votre navigateur et ne sont envoyés nulle part.</p>
    <h2>L'application connectée</h2>
    <p>Elle conserve deux types de données :</p>
    <ul>
      <li>le compte de l'artisan : son adresse e-mail, le nom, le logo et la couleur de son entreprise ;</li>
      <li>les devis qu'il saisit : prénom, nom, e-mail et ville du client, travaux, montant, dates, relances et statut.</li>
    </ul>
    <p>
      L'artisan est responsable des données de ses clients. ÉchoDevis les traite pour son compte, dans le seul but de relancer un devis
      que le client a lui-même demandé. Un devis enregistré sans l'accord du client pour être recontacté n'est jamais relancé, et
      chaque relance contient un lien qui arrête la séquence.
    </p>
    <h2>Prestataires</h2>
    <ul>
      <li>Supabase : base de données et connexion par lien e-mail.</li>
      <li>Vercel : hébergement du site et de la tâche d'envoi du matin.</li>
      <li>Resend : envoi des relances, si l'artisan active l'envoi automatique.</li>
      <li>Anthropic (Claude) : rédaction des relances, si elle est activée. L'adresse e-mail du client ne lui est jamais transmise.</li>
    </ul>
    <h2>Durée et droits</h2>
    <p>
      Les données sont gardées tant que le compte existe. Supprimer le compte supprime toutes ses données. Vous pouvez demander l'accès,
      la correction ou la suppression de vos données en écrivant à <a href="mailto:yannmoukoulou@yahoo.com">yannmoukoulou@yahoo.com</a>,
      et saisir la CNIL si la réponse ne vous convient pas.
    </p>
  </>
);

const PAGES = {
  mentions: MENTIONS,
  confidentialite: CONFIDENTIALITE,
  fonctionnement: (
    <>
      <h1>Fonctionnement et données</h1>
      <Cadre />
    </>
  ),
};

export default function Legal({ page }: { page: keyof typeof PAGES }) {
  return (
    <div className="app accueil legal">
      <header className="entete">
        <a href="/">
          <img className="logo" src="/logo.png" alt="ÉchoDevis, retour à l'accueil" />
        </a>
      </header>
      <article>{PAGES[page]}</article>
      <PiedDePage />
    </div>
  );
}
