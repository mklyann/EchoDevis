import { ALire } from "./components/Cartes";
import CartesGuides from "./components/CartesGuides";
import Icone from "./components/Icone";
import Page from "./components/Page";
import Sequence, { Etape } from "./components/Sequence";
import { filGuides } from "./lib/guides";

const MESSAGES: Etape[] = [
  { jour: "J+1", titre: "Vérifier", texte: "Le devis est arrivé ? Proposez votre aide." },
  { jour: "J+3", titre: "Répondre à l'hésitation", texte: "Le prix, le délai ou un point technique." },
  { jour: "J+7", titre: "Prévenir que vous n'écrirez plus", texte: "Et laisser la porte ouverte." },
];

export default function Guides() {
  return (
    <Page
      chemin="/guides"
      fil={filGuides()}
      titre="Relancer un devis, métier par métier"
      phrase="Pour chaque métier du bâtiment : quand écrire, trois e-mails à copier et quoi répondre au client qui hésite."
      visuel={
        <div>
          <h2>Trois messages, pas plus</h2>
          <Sequence etapes={MESSAGES} legende="" />
        </div>
      }
    >
      <section>
        <h2>Les guides par métier</h2>
        <p>Chacun contient trois e-mails à copier, les hésitations fréquentes et les erreurs à éviter.</p>
        <CartesGuides />
        <p className="muted">
          Ces conseils portent aussi sur ce qu'il faut vérifier côté légal, mais ce n'est pas un conseil juridique : ces textes doivent encore être
          relus par un juriste.
        </p>
      </section>

      <section className="pile">
        <article className="rubrique" id="regles">
          <Icone nom="bouclier" />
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
        </article>
        <article className="rubrique">
          <Icone nom="arret" />
          <h2>Accord et désinscription, en pratique</h2>
          <p>
            Ajoutez une case non cochée sur votre demande de devis, par exemple : « J'accepte d'être recontacté par e-mail au sujet de ce devis. »
            Notez la date et gardez le document. Sans cette case, préférez le téléphone.
          </p>
          <p>
            À la fin de chaque relance, dites comment arrêter. Une phrase suffit : « Répondez STOP et je ne vous écrirai plus au sujet de ce
            devis. » Puis tenez parole, même si le client ne vous a pas dit non pour les travaux. La page{" "}
            <a href="/confiance">Accord du client et données</a> explique comment ÉchoDevis applique ces deux règles.
          </p>
        </article>
        <article className="rubrique">
          <Icone nom="journal" />
          <h2>Compter ce que les relances apportent</h2>
          <p>
            Notez les devis envoyés, les réponses reçues sans relance, puis celles qui arrivent après une relance. Chaque guide montre le calcul sur
            un exemple fictif. Gardez toujours les deux nombres à côté du pourcentage : sur peu de devis, un seul client le fait beaucoup changer.
          </p>
        </article>
        <p>
          <a href="/demo?vue=relances">Voir des relances déjà écrites dans la démo</a>
        </p>
      </section>

      <ALire liens={["/confiance", "/fonctionnement", "/tarifs"]} />
    </Page>
  );
}
