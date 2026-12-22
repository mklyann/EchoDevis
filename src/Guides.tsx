import Logo from "./components/Logo";
import PiedDePage from "./components/PiedDePage";

const METIERS = [
  {
    metier: "Plombier, chauffagiste",
    moment: "Distinguez la panne du projet. Pour une fuite ou un chauffe-eau en panne, un appel vaut mieux qu'un e-mail trois jours plus tard. Pour une salle de bains ou une chaudière, laissez le temps de comparer.",
    message: "Avez-vous pu regarder le devis pour votre chauffe-eau ? Si la marque ou la capacité vous fait hésiter, je peux vous proposer une autre solution.",
    eviter: "Annoncer une date d'intervention que vous n'êtes pas sûr de tenir.",
  },
  {
    metier: "Électricien",
    moment: "Un devis de mise en sécurité est difficile à lire pour un particulier. La première relance sert surtout à expliquer.",
    message: "Certaines lignes du devis sont techniques. Voulez-vous que je vous explique ce qui est nécessaire et ce qui peut attendre ?",
    eviter: "Faire peur pour obtenir une signature. Si l'installation présente un danger, dites lequel, précisément et par écrit.",
  },
  {
    metier: "Peintre",
    moment: "Le client hésite souvent sur les couleurs ou sur les pièces à faire. Relancez avec une question simple, à laquelle il peut répondre en une ligne.",
    message: "Avez-vous choisi les teintes ? Nous pouvons aussi commencer par une seule pièce et voir la suite ensuite.",
    eviter: "Promettre une remise si le client signe vite, sans l'avoir écrite dans le devis avec sa durée.",
  },
  {
    metier: "Menuisier",
    moment: "Fenêtres et portes demandent une fabrication. Rappelez le délai réel de votre fournisseur, sans l'exagérer.",
    message: "Je reviens vers vous pour vos fenêtres. Le délai de fabrication commence à la commande : dites-moi si une date vous arrange.",
    eviter: "Inventer une hausse de prix ou une fin de stock.",
  },
  {
    metier: "Couvreur",
    moment: "Le client compare plusieurs devis et craint le démarchage. Rappelez que vous répondez à sa demande, avec la date de votre visite.",
    message: "Suite à ma visite, avez-vous des questions sur la réfection de la toiture ? Je peux vous renvoyer les photos prises sur place.",
    eviter: "Relancer un client qui n'a rien demandé, ou l'appeler à répétition.",
  },
];

export default function Guides() {
  return (
    <div className="app accueil legal">
      <header className="entete">
        <Logo />
      </header>
      <article>
        <h1>Relancer un devis, métier par métier</h1>
        <p>
          Des conseils pour relancer sans insister, et ce qu'il faut vérifier côté légal. Ce n'est pas un conseil juridique : ces textes doivent
          encore être relus par un juriste.
        </p>

        <h2>Les règles pour tous les métiers</h2>
        <ul>
          <li>
            Demandez l'accord du client au moment du devis, avec une case qu'il coche lui-même, et gardez-en la trace. La CNIL demande en
            principe{" "}
            <a href="https://www.cnil.fr/fr/la-prospection-commerciale-par-courrier-electronique">un accord préalable pour démarcher un particulier par e-mail</a>.
          </li>
          <li>
            Pour les SMS, il faut <a href="https://www.cnil.fr/fr/la-prospection-commerciale-par-sms-mms">un accord qui parle des SMS</a>.
            Celui donné pour l'e-mail ne suffit pas.
          </li>
          <li>Dites qui vous êtes, de quel devis vous parlez, et comment ne plus recevoir de message.</li>
          <li>Arrêtez dès que le client répond, même si c'est pour dire non.</li>
          <li>
            Un particulier qui signe à distance a en principe{" "}
            <a href="https://www.dev-ix.fr/guides/droit-de-retractation-travaux">14 jours pour changer d'avis</a>. Vous devez l'en informer et lui
            fournir le formulaire. Il existe des exceptions, par exemple pour certaines réparations urgentes.
          </li>
        </ul>

        {METIERS.map(({ metier, moment, message, eviter }) => (
          <section key={metier}>
            <h2>{metier}</h2>
            <p>{moment}</p>
            <p>
              <strong>À écrire :</strong> « {message} »
            </p>
            <p>
              <strong>À éviter :</strong> {eviter}
            </p>
          </section>
        ))}

        <p>
          <a href="/demo">Voir trois relances déjà écrites dans la démo</a>
        </p>
      </article>
      <PiedDePage />
    </div>
  );
}
