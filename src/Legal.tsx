import Cadre from "./components/Cadre";
import Limites from "./components/Limites";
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
    <p>Elle conserve trois types de données :</p>
    <ul>
      <li>le compte de l'artisan : son adresse e-mail, le nom, le logo et la couleur de son entreprise ;</li>
      <li>les devis qu'il saisit : prénom, nom, e-mail et ville du client, travaux, montant, dates, relances et statut ;</li>
      <li>s'il les joint, les devis en PDF, et pour un devis signé en ligne : le nom du signataire, l'adresse e-mail du client, la date, l'adresse IP et l'empreinte du PDF.</li>
    </ul>
    <p>
      L'artisan est responsable des données de ses clients. ÉchoDevis les traite pour son compte, dans le seul but de relancer un devis
      que le client a lui-même demandé. Un devis enregistré sans l'accord du client pour être recontacté n'est jamais relancé, et
      chaque relance contient un lien qui arrête la séquence.
    </p>
    <p>
      Un PDF est lu dans le navigateur de l'artisan, puis gardé avec le devis pour que le client puisse le consulter. Il n'est jamais transmis à
      l'IA.
    </p>
    <p>
      Pour éviter les abus, l'adresse e-mail et l'adresse IP de chaque demande de connexion sont gardées un jour, puis effacées.
    </p>
    <h2>Les agences</h2>
    <p>
      Une demande de pilote (nom de l'agence, e-mail, message) nous arrive par e-mail et sert seulement à y répondre. Une agence gère
      les devis de ses clients artisans depuis son compte : elle voit donc leurs données.
    </p>
    <h2>Prestataires</h2>
    <ul>
      <li>Supabase : base de données et comptes.</li>
      <li>Vercel : hébergement du site et de la tâche d'envoi du matin.</li>
      <li>Resend : envoi des e-mails de connexion, des relances que l'artisan valide ou dont il automatise l'envoi, des alertes, des copies de devis signés et des demandes de pilote.</li>
      <li>Anthropic (Claude) : rédaction des relances, si elle est activée. L'adresse e-mail du client ne lui est jamais transmise.</li>
    </ul>
    <h2>Durée et droits</h2>
    <p>
      Les données sont gardées tant que le compte existe. Un devis supprimé quitte les listes, mais ses informations restent dans la base et le journal en garde la trace : c'est la preuve de ce qui a
      été envoyé, et cela évite de réécrire à un client qui a refusé. Supprimer le compte supprime toutes ses données. Vous pouvez demander l'accès,
      la correction ou la suppression de vos données en écrivant à <a href={`mailto:${CONTACT}`}>{CONTACT}</a>,
      et saisir la CNIL si la réponse ne vous convient pas.
    </p>
  </>
);

const CONFIANCE = (
  <>
    <h1>Relancer sans déranger, et pouvoir le montrer</h1>
    <p>
      Cette page explique ce que fait ÉchoDevis. Ce n'est pas un conseil juridique, et aucun outil ne peut garantir votre conformité à votre
      place.
    </p>
    <h2>Pourquoi l'accord du client</h2>
    <p>
      Pour écrire à un particulier par e-mail dans un but commercial, la CNIL demande en principe{" "}
      <a href="https://www.cnil.fr/fr/la-prospection-commerciale-par-courrier-electronique">son accord préalable</a>. Sa page ne parle pas du
      cas d'un devis que le client a demandé. Dans le doute, ÉchoDevis retient la règle la plus prudente : sans accord noté, aucun envoi.
    </p>
    <h2>Ce que l'accord change</h2>
    <p>
      C'est vous qui recueillez l'accord, au moment de la demande de devis, puis qui cochez la case. Un devis sans accord reste dans votre
      liste mais n'entre jamais dans les relances, même s'il vient d'un import. ÉchoDevis ne peut pas vérifier que le client a dit oui :
      gardez-en une trace.
    </p>
    <h2>Comment le client arrête</h2>
    <p>
      Chaque relance se termine par un lien personnel. La page s'ouvre au nom de votre entreprise et le client confirme, pour ce devis ou pour
      tous. Ouvrir le lien ne suffit pas : certains antivirus ouvrent les liens tout seuls et le désinscriraient sans lui.
    </p>
    <h2>La signature en ligne, encore à l'essai</h2>
    <p>
      Le client lit le devis en PDF, écrit son nom et confirme son accord, sans créer de compte. C'est une signature électronique simple. Elle
      peut servir de preuve, mais elle est{" "}
      <a href="https://youtrust.com/fr-fr/blog/signature-electronique-code-civil">contestable</a> : ÉchoDevis ne vérifie pas l'identité du
      signataire. Pour un gros chantier, préférez une signature en personne ou un prestataire spécialisé.
    </p>
    <p>
      Sont gardés : le nom, l'adresse e-mail du client, la date et l'heure, l'adresse IP, le PDF signé et son empreinte. Une copie est adressée au
      client. Cette copie et le PDF ouvert depuis la page de signature portent la mention « Signé par », avec la date, l'heure et l'empreinte. Personne ne peut signer en ouvrant simplement le lien.
    </p>
    <p>
      Pendant l'essai, le bouton « Lire et signer le devis » apparaît dans une relance à deux conditions : le PDF du devis est joint, et l'e-mail
      du client est votre propre adresse de réponse. Un vrai client ne le reçoit donc pas encore, et l'outil vous le dit avant chaque envoi. La
      signature s'ouvrira à vos clients après l'avis d'un juriste,
      notamment sur l'information due aux particuliers, qui ont en principe{" "}
      <a href="https://www.dev-ix.fr/guides/droit-de-retractation-travaux">14 jours pour changer d'avis</a>.
    </p>
    <h2>Les limites à connaître avant de commencer</h2>
    <Limites />
    <h2>Ce qui est gardé, et combien de temps</h2>
    <p>
      Vos devis et vos relances sont gardés tant que votre compte existe. Un devis supprimé quitte vos listes mais reste dans le journal, comme
      preuve de ce qui a été envoyé. Le journal garde aussi les alertes que vous avez reçues. Supprimer le compte efface tout. Le journal s'exporte en CSV.
    </p>
    <h2>Où sont les données</h2>
    <p>
      La base de données est en Europe, chez Supabase. Le site (Vercel), l'envoi des e-mails (Resend) et la rédaction (Anthropic) passent par
      des entreprises américaines : des données peuvent donc être traitées hors d'Europe pendant ces étapes.
    </p>
    <h2>Ce que reçoit l'IA</h2>
    <p>
      Pour rédiger une relance, l'IA reçoit le prénom, le nom et la ville du client, les travaux, le montant et la date du devis, ainsi que
      votre signature. Elle ne reçoit jamais l'adresse e-mail du client. Si l'IA n'est pas activée, le message vient d'un modèle et rien ne
      lui est transmis.
    </p>
    <h2>Avant un usage commercial</h2>
    <p>
      Ces règles et nos textes doivent encore être validés par un juriste avant tout usage commercial. Voir aussi{" "}
      <a href="/confidentialite">Confidentialité</a> et <a href="/cgu">Conditions d'utilisation</a>.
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
      Pendant le test, le service peut évoluer, s'interrompre ou contenir des erreurs. Une relance peut ne pas être envoyée : ne comptez pas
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
        Envois : ÉchoDevis transmet les messages au service d'envoi et affiche dans le journal ce qui a été envoyé, refusé ou arrêté. La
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
  confiance: CONFIANCE,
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
