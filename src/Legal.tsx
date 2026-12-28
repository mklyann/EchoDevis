import { ReactNode } from "react";
import Capture from "./components/Capture";
import { ALire } from "./components/Cartes";
import Icone, { NomIcone } from "./components/Icone";
import Limites from "./components/Limites";
import Page from "./components/Page";
import { CONTACT } from "./lib/contact";

type Section = [titre: string, contenu: ReactNode, icone?: NomIcone];

const ancre = (titre: string) => titre.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z]+/g, "-");
const ancres = (sections: Section[]) => sections.map(([titre]): [string, string] => [ancre(titre), titre]);

// Seules les mentions légales, les CGU et la confidentialité nomment l'éditeur.
const EDITEUR = (
  <ul>
    <li>Éditeur : Yann Moukoulou, entrepreneur individuel (micro-entreprise)</li>
    <li>SIREN : 985408376</li>
    <li>SIRET : 98540837600012</li>
    <li>Adresse : 92 Boulevard Edouard Vaillant, 93300 Aubervilliers, France</li>
    <li>
      E-mail : <a href={`mailto:${CONTACT}`}>{CONTACT}</a>
    </li>
    <li>TVA non applicable, article 293 B du CGI</li>
  </ul>
);

const MENTIONS: Section[] = [
  [
    "Éditeur",
    <>
      {EDITEUR}
      <p>
        Téléphone : <a href="tel:+33669935148">+33 6 69 93 51 48</a>
      </p>
      <p>Directeur de la publication : Yann Moukoulou.</p>
    </>,
  ],
  [
    "Hébergement",
    <>
      <p>Site hébergé par Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, États-Unis. Téléphone : +1 559 288 7060.</p>
      <p>Données de l'application connectée hébergées par Supabase Inc., dans une base située en Europe.</p>
    </>,
  ],
  [
    "Statut",
    <>
      <p>
        ÉchoDevis est en phase de test. La démo utilise uniquement des données fictives. Ces mentions et la politique de confidentialité
        seront revues avec un juriste avant tout usage commercial.
      </p>
    </>,
  ],
];

const CONFIDENTIALITE: Section[] = [
  [
    "La démo",
    <>
      <p>La démo ne demande aucun compte. Les devis que vous y ajoutez restent dans votre navigateur et ne sont envoyés nulle part.</p>
    </>,
  ],
  [
    "L'application connectée",
    <>
      <p>Elle conserve trois types de données :</p>
      <ul>
        <li>le compte de l'artisan : son adresse e-mail, le nom, le logo et la couleur de son entreprise ;</li>
        <li>les devis qu'il saisit : prénom, nom, e-mail et ville du client, travaux, montant, dates, relances et statut ;</li>
        <li>s'il les joint, les devis en PDF, et pour un devis signé en ligne : le nom du signataire, l'adresse e-mail du client, la date, l'adresse IP et l'empreinte du PDF.</li>
      </ul>
      <p>
        Le responsable du traitement des données du compte est Yann Moukoulou, entrepreneur individuel, éditeur d'ÉchoDevis (voir les{" "}
        <a href="/mentions-legales">mentions légales</a>). Pour exercer vos droits, écrivez à <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.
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
    </>,
  ],
  [
    "Les agences",
    <>
      <p>
        Une demande de pilote (nom de l'agence, e-mail, message) nous arrive par e-mail et sert seulement à y répondre. Une agence gère
        les devis de ses clients artisans depuis son compte : elle voit donc leurs données.
      </p>
    </>,
  ],
  [
    "Prestataires",
    <>
      <ul>
        <li>Supabase : base de données et comptes.</li>
        <li>Vercel : hébergement du site et de la tâche d'envoi du matin.</li>
        <li>Resend : envoi des e-mails de connexion, des relances que l'artisan valide ou dont il automatise l'envoi, des alertes, des copies de devis signés et des demandes de pilote.</li>
        <li>Anthropic (Claude) : rédaction des relances, si elle est activée. L'adresse e-mail du client ne lui est jamais transmise.</li>
      </ul>
    </>,
  ],
  [
    "Durée et droits",
    <>
      <p>
        Les données sont gardées tant que le compte existe. Un devis supprimé quitte les listes, mais ses informations restent dans la base et le journal en garde la trace : c'est la preuve de ce qui a
        été envoyé, et cela évite de réécrire à un client qui a refusé. Supprimer le compte supprime toutes ses données. Vous pouvez demander l'accès,
        la correction ou la suppression de vos données en écrivant à <a href={`mailto:${CONTACT}`}>{CONTACT}</a>,
        et saisir la CNIL si la réponse ne vous convient pas.
      </p>
    </>,
  ],
];

const CONFIANCE: Section[] = [
  [
    "Pourquoi l'accord du client",
    <>
      <p>
        Pour écrire à un particulier par e-mail dans un but commercial, la CNIL demande en principe{" "}
        <a href="https://www.cnil.fr/fr/la-prospection-commerciale-par-courrier-electronique">son accord préalable</a>. Sa page ne parle pas du
        cas d'un devis que le client a demandé. Dans le doute, ÉchoDevis retient la règle la plus prudente : sans accord noté, aucun envoi.
      </p>
    </>,
    "bouclier",
  ],
  [
    "Ce que l'accord change",
    <>
      <p>
        C'est vous qui recueillez l'accord, au moment de la demande de devis, puis qui cochez la case. Un devis sans accord reste dans votre
        liste mais n'entre jamais dans les relances, même s'il vient d'un import. ÉchoDevis ne peut pas vérifier que le client a dit oui :
        gardez-en une trace.
      </p>
      <blockquote className="citation">« J'accepte d'être recontacté par e-mail au sujet de ce devis. »</blockquote>
    </>,
    "cadenas",
  ],
  [
    "Comment le client arrête",
    <>
      <p>
        Chaque relance se termine par un lien personnel. La page s'ouvre au nom de votre entreprise et le client confirme, pour ce devis ou pour
        tous. Ouvrir le lien ne suffit pas : certains antivirus ouvrent les liens tout seuls et le désinscriraient sans lui.
      </p>
      <Capture nom="desinscription" lien="/demo/desinscription?d=demo-simulation">
        Essayer la page de désinscription
      </Capture>
    </>,
    "arret",
  ],
  [
    "La signature en ligne, encore à l'essai",
    <>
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
      <Capture nom="signature" lien="/demo?vue=apercu">
        Ouvrir la page de signature
      </Capture>
    </>,
    "signature",
  ],
  [
    "Les limites à connaître avant de commencer",
    <>
      <Limites />
    </>,
    "limite",
  ],
  [
    "Ce qui est gardé, et combien de temps",
    <>
      <p>
        Vos devis et vos relances sont gardés tant que votre compte existe. Un devis supprimé quitte vos listes mais reste dans le journal, comme
        preuve de ce qui a été envoyé. Le journal garde aussi les alertes que vous avez reçues. Supprimer le compte efface tout. Le journal s'exporte en CSV.
      </p>
    </>,
    "journal",
  ],
  [
    "Où sont les données",
    <>
      <p>
        La base de données est en Europe, chez Supabase. Le site (Vercel), l'envoi des e-mails (Resend) et la rédaction (Anthropic) passent par
        des entreprises américaines : des données peuvent donc être traitées hors d'Europe pendant ces étapes.
      </p>
    </>,
    "donnees",
  ],
  [
    "Ce que reçoit l'IA",
    <>
      <p>
        Pour rédiger une relance, l'IA reçoit le prénom, le nom et la ville du client, les travaux, le montant et la date du devis, ainsi que
        votre signature. Elle ne reçoit jamais l'adresse e-mail du client. Si l'IA n'est pas activée, le message vient d'un modèle et rien ne
        lui est transmis.
      </p>
    </>,
    "ia",
  ],
  [
    "Avant un usage commercial",
    <>
      <p>
        Ces règles et nos textes doivent encore être validés par un juriste avant tout usage commercial. Voir aussi{" "}
        <a href="/confidentialite">Confidentialité</a> et <a href="/cgu">Conditions d'utilisation</a>.
      </p>
    </>,
    "duree",
  ],
];

const CGU: Section[] = [
  [
    "Le service",
    <>
      <p>
        ÉchoDevis aide les artisans à relancer les clients qui n'ont pas répondu à un devis. La démo est ouverte à tous, avec des données
        fictives. L'espace connecté est réservé aux entreprises qui participent au test.
      </p>
    </>,
  ],
  [
    "Prix",
    <>
      <p>
        Le service est gratuit pendant la phase de test. Le prix prévu ensuite est de 19 € HT par mois, sans engagement. Rien ne sera facturé
        sans votre accord : vous serez prévenu avant la fin du test et libre d'arrêter.
      </p>
      <p>Les prix sont affichés hors taxes. TVA non applicable, article 293 B du CGI.</p>
    </>,
  ],
  [
    "Ce à quoi vous vous engagez",
    <>
      <ul>
        <li>Ne relancer que des clients qui vous ont demandé un devis et ont accepté d'être recontactés par e-mail.</li>
        <li>Saisir des informations exactes et relire les messages que vous envoyez vous-même.</li>
        <li>Arrêter les relances d'un client qui vous le demande, même s'il n'utilise pas le lien de désinscription.</li>
        <li>Garder pour vous l'accès à votre compte.</li>
      </ul>
    </>,
  ],
  [
    "Disponibilité",
    <>
      <p>
        Pendant le test, le service peut évoluer, s'interrompre ou contenir des erreurs. Une relance peut ne pas être envoyée : ne comptez pas
        uniquement sur ÉchoDevis pour suivre un devis important, et gardez une copie de vos devis.
      </p>
    </>,
  ],
  [
    "Données et fin du compte",
    <>
      <p>
        Vous restez responsable des données de vos clients. Leur traitement est décrit dans la page{" "}
        <a href="/confidentialite">Confidentialité</a>. Vous pouvez supprimer votre compte à tout moment depuis les réglages, ce qui efface
        vos devis et vos relances. Un compte qui sert à envoyer des messages non sollicités peut être fermé.
      </p>
    </>,
  ],
  [
    "Projet de conditions pour l'offre payante",
    <>
      <p>Ces points ne s'appliquent pas encore. Vous devrez les accepter avant tout paiement, dans leur version définitive.</p>
      <ul>
        <li>Prix : 19 € HT par mois et par entreprise, payés par carte au début de chaque mois. Une facture est émise à chaque paiement.</li>
        <li>Renouvellement : l'abonnement se renouvelle chaque mois. Un changement de prix est annoncé par e-mail au moins 30 jours avant.</li>
        <li>Résiliation : en un clic depuis les réglages, sans frais ni préavis. L'accès reste ouvert jusqu'à la fin du mois payé.</li>
        <li>
          Envois : ÉchoDevis transmet les messages au service d'envoi et affiche dans le journal ce qui a été envoyé, refusé ou arrêté. La
          réception par le client ne peut pas être garantie. Vous répondez du contenu des messages et de l'accord de vos clients.
        </li>
        <li>Données : vous en restez propriétaire. Supprimer le compte arrête l'abonnement et efface vos devis et vos relances ; les factures sont conservées le temps exigé par la loi.</li>
      </ul>
    </>,
  ],
  [
    "Droit applicable et contact",
    <>
      {EDITEUR}
      <p>
        Ces conditions suivent le droit français. Si elles changent, la date en haut de cette page est mise à jour. Une question :{" "}
        <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.
      </p>
    </>,
  ],
];

const TEXTES = {
  "mentions-legales": {
    titre: "Mentions légales",
    h1: "Mentions légales d'ÉchoDevis",
    phrase: "Éditeur, hébergement et statut du site, pendant la phase de test.",
    sections: MENTIONS,
  },
  confidentialite: {
    titre: "Confidentialité",
    h1: "Confidentialité et données personnelles",
    phrase: "Données gardées par ÉchoDevis, prestataires, durée de conservation et droits des artisans et de leurs clients.",
    sections: CONFIDENTIALITE,
  },
  cgu: {
    titre: "Conditions d'utilisation",
    h1: "Conditions d'utilisation d'ÉchoDevis",
    phrase: (
      <>
        <strong className="badge">En vigueur le 26 décembre 2026</strong>, pour la phase de test d'ÉchoDevis.
      </>
    ),
    sections: CGU,
  },
};

export function Introuvable() {
  return (
    <Page
      chemin=""
      clair
      sansAppel
      surtitre="Erreur 404"
      titre="Page introuvable"
      phrase="Cette adresse n'existe pas ou n'existe plus."
      actions={
        <a className="btn" href="/">
          Aller à l'accueil
        </a>
      }
    >
      <ALire titre="Vous cherchiez peut-être" liens={["/demo", "/fonctionnement", "/tarifs", "/guides", "/confiance", "/agences"]} />
    </Page>
  );
}

export function Confiance() {
  return (
    <Page
      chemin="/confiance"
      surtitre="Accord du client et données"
      titre="Relancer sans déranger, et pouvoir le montrer"
      phrase="Cette page explique ce que fait ÉchoDevis. Ce n'est pas un conseil juridique, et aucun outil ne peut garantir votre conformité à votre place."
      visuel={
        <ul className="faits">
          <li>
            <Icone nom="bouclier" /> Sans accord noté, aucun envoi.
          </li>
          <li>
            <Icone nom="arret" /> Chaque relance se termine par un lien personnel.
          </li>
          <li>
            <Icone nom="donnees" /> La base de données est en Europe, chez Supabase.
          </li>
          <li>
            <Icone nom="ia" /> L'IA ne reçoit jamais l'adresse e-mail du client.
          </li>
        </ul>
      }
      sommaire={ancres(CONFIANCE)}
    >
      <section>
        <div className="pile">
          {CONFIANCE.map(([titre, contenu, icone]) => (
            <article key={titre} className="rubrique" id={ancre(titre)}>
              <Icone nom={icone!} />
              <h2>{titre}</h2>
              {contenu}
            </article>
          ))}
        </div>
      </section>

      <ALire liens={["/fonctionnement", "/guides", "/tarifs"]} />
    </Page>
  );
}

function Legal({ chemin }: { chemin: keyof typeof TEXTES }) {
  const { h1, phrase, sections } = TEXTES[chemin];
  return (
    <Page
      chemin={`/${chemin}`}
      clair
      sansAppel
      surtitre="Informations légales"
      titre={h1}
      phrase={phrase}
      visuel={
        <div className="moment">
          <p>
            Contact : <a href={`mailto:${CONTACT}`}>{CONTACT}</a>
          </p>
          <ul>
            {Object.entries(TEXTES)
              .filter(([c]) => c !== chemin)
              .map(([c, t]) => (
                <li key={c}>
                  <a href={`/${c}`}>{t.titre}</a>
                </li>
              ))}
          </ul>
        </div>
      }
      sommaire={ancres(sections)}
    >
      <section>
        <div className="bloc texte">
          {sections.map(([t, contenu]) => (
            <div key={t}>
              <h2 id={ancre(t)}>{t}</h2>
              {contenu}
            </div>
          ))}
        </div>
      </section>
    </Page>
  );
}

export const Mentions = () => <Legal chemin="mentions-legales" />;
export const Confidentialite = () => <Legal chemin="confidentialite" />;
export const Cgu = () => <Legal chemin="cgu" />;
