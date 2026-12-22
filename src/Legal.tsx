import Cadre from "./components/Cadre";
import Logo from "./components/Logo";
import { CONTACT } from "./lib/contact";
import PiedDePage from "./components/PiedDePage";

const MENTIONS = (
  <>
    <h1>Mentions légales</h1>
    <h2>Éditeur</h2>
    <p>
      ÉchoDevis est un projet personnel de Yann Moukoulou, édité à titre non professionnel. Contact :{" "}
      <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.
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
    <p>
      Pour éviter les abus, l'adresse e-mail et l'adresse IP de chaque demande de connexion sont gardées un jour, puis effacées.
    </p>
    <h2>Prestataires</h2>
    <ul>
      <li>Supabase : base de données et comptes.</li>
      <li>Vercel : hébergement du site et de la tâche d'envoi du matin.</li>
      <li>Resend : envoi des e-mails de connexion, et des relances si l'artisan active l'envoi automatique.</li>
      <li>Anthropic (Claude) : rédaction des relances, si elle est activée. L'adresse e-mail du client ne lui est jamais transmise.</li>
    </ul>
    <h2>Durée et droits</h2>
    <p>
      Les données sont gardées tant que le compte existe. Un devis supprimé après une relance ou une désinscription quitte les listes, mais reste dans le journal comme preuve de ce qui a été
      envoyé et pour ne plus écrire à un client qui a refusé. Supprimer le compte supprime toutes ses données. Vous pouvez demander l'accès,
      la correction ou la suppression de vos données en écrivant à <a href={`mailto:${CONTACT}`}>{CONTACT}</a>,
      et saisir la CNIL si la réponse ne vous convient pas.
    </p>
  </>
);

const CGU = (
  <>
    <h1>Conditions d'utilisation</h1>
    <p>En vigueur le 22 décembre 2026, pour la phase de test d'ÉchoDevis.</p>
    <h2>Le service</h2>
    <p>
      ÉchoDevis aide les artisans à relancer les clients qui n'ont pas répondu à un devis. La démo est ouverte à tous, avec des données
      fictives. L'espace connecté est réservé aux entreprises qui participent au test.
    </p>
    <h2>Prix</h2>
    <p>
      Le service est gratuit pendant la phase de test. Le prix prévu ensuite est de 19 € par mois, sans engagement. Rien ne sera facturé
      sans votre accord : vous serez prévenu avant la fin du test et libre d'arrêter.
    </p>
    <h2>Ce à quoi vous vous engagez</h2>
    <ul>
      <li>Ne relancer que des clients qui vous ont demandé un devis et ont accepté d'être recontactés par e-mail.</li>
      <li>Saisir des informations exactes et relire les messages que vous envoyez vous-même.</li>
      <li>Arrêter les relances d'un client qui vous le demande, même s'il n'utilise pas le lien de désinscription.</li>
      <li>Garder pour vous l'accès à votre compte.</li>
    </ul>
    <h2>Disponibilité</h2>
    <p>
      Pendant le test, le service peut évoluer, s'interrompre ou contenir des erreurs. Une relance peut ne pas partir : ne comptez pas
      uniquement sur ÉchoDevis pour suivre un devis important, et gardez une copie de vos devis.
    </p>
    <h2>Données et fin du compte</h2>
    <p>
      Vous restez responsable des données de vos clients. Leur traitement est décrit dans la page{" "}
      <a href="/confidentialite">Confidentialité</a>. Vous pouvez supprimer votre compte à tout moment depuis les réglages, ce qui efface
      vos devis et vos relances. Un compte qui sert à envoyer des messages non sollicités peut être fermé.
    </p>
    <h2>Projet de conditions pour l'offre payante</h2>
    <p>Ces points ne s'appliquent pas encore. Vous devrez les accepter avant tout paiement, dans leur version définitive.</p>
    <ul>
      <li>Prix : 19 € par mois et par entreprise, payés par carte au début de chaque mois. Une facture est émise à chaque paiement.</li>
      <li>Renouvellement : l'abonnement se renouvelle chaque mois. Un changement de prix est annoncé par e-mail au moins 30 jours avant.</li>
      <li>Résiliation : en un clic depuis les réglages, sans frais ni préavis. L'accès reste ouvert jusqu'à la fin du mois payé.</li>
      <li>
        Envois : ÉchoDevis transmet les messages au service d'envoi et affiche dans le journal ce qui est parti, refusé ou arrêté. La
        réception par le client ne peut pas être garantie. Vous répondez du contenu des messages et de l'accord de vos clients.
      </li>
      <li>Données : vous en restez propriétaire. Supprimer le compte arrête l'abonnement et efface vos devis et vos relances ; les factures sont conservées le temps exigé par la loi.</li>
    </ul>
    <h2>Droit applicable et contact</h2>
    <p>
      Ces conditions suivent le droit français. Si elles changent, la date en haut de cette page est mise à jour. Une question :{" "}
      <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.
    </p>
  </>
);

const INTROUVABLE = (
  <>
    <h1>Page introuvable</h1>
    <p>Cette adresse n'existe pas ou n'existe plus.</p>
    <p>
      <a href="/">Aller à l'accueil</a> ou <a href="/demo">essayer la démo</a>.
    </p>
  </>
);

const PAGES = {
  mentions: MENTIONS,
  cgu: CGU,
  introuvable: INTROUVABLE,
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
        <Logo />
      </header>
      <article>{PAGES[page]}</article>
      <PiedDePage />
    </div>
  );
}
