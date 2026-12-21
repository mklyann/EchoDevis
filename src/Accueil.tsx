import { todayIso } from "./lib/dates";
import { formatPercent } from "./lib/format";
import { genererDemo, ARTISAN_DEMO } from "./lib/demo";
import { statistiques } from "./lib/stats";
import { relanceModele } from "./lib/modeles";
import { Rapport } from "./components/TableauDeBord";
import PiedDePage from "./components/PiedDePage";
import Sequence from "./components/Sequence";

const demo = genererDemo(todayIso());
const s = statistiques(demo);
const devis = demo.find((d) => d.statut === "en_attente") ?? demo[0];
const exemple = relanceModele(devis, 1, ARTISAN_DEMO);

const ETAPES = [
  ["Vous ajoutez le devis", "Client, travaux, montant, et son accord pour être recontacté."],
  ["La relance est prête", "À J+1, J+3 et J+7, un message personnalisé, au ton d'un artisan qui écrit lui-même."],
  ["Le client répond", "Un clic sur « Le client a répondu » et il ne reçoit plus rien."],
  ["Vous voyez le résultat", "Réponses obtenues et devis signés grâce aux relances."],
];

const GARANTIES = [
  ["Avec l'accord du client", "Un devis enregistré sans son accord n'est jamais relancé."],
  ["Trois relances, pas plus", "Et jamais plus d'une par jour pour un même client."],
  ["Un clic pour arrêter", "Chaque message se termine par un lien de désinscription personnel."],
];

export default function Accueil() {
  return (
    <div className="app accueil">
      <header className="entete">
        <img className="logo" src="/logo.png" alt="ÉchoDevis" />
        <nav className="actions">
          <a className="btn discret" href="/app">
            Se connecter
          </a>
          <a className="btn" href="/demo">
            Essayer la démo
          </a>
        </nav>
      </header>

      <section className="hero bande">
        <div>
          <h1>Beaucoup de devis restent sans réponse parce que personne ne relance le client.</h1>
          <p className="accroche">
            ÉchoDevis repère vos devis en attente et prépare les relances à votre nom. Pour les artisans du bâtiment.
          </p>
          <div className="actions">
            <a className="btn clair" href="/demo">
              Essayer la démo, sans compte
            </a>
            <a className="btn contour" href="#video">
              Voir la vidéo
            </a>
          </div>
        </div>
        <Sequence />
      </section>

      <section>
        <h2>Comment ça marche</h2>
        <ol className="frise">
          {ETAPES.map(([titre, texte]) => (
            <li key={titre}>
              <strong>{titre}</strong>
              <p className="muted">{texte}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="exemple">
        <div>
          <h2>Ce que reçoit votre client</h2>
          <p>
            Un message court, qui reprend son devis et ses travaux. Le ton change d'une relance à l'autre : un rappel, une question, puis
            un dernier message avant de classer le dossier.
          </p>
          <p>Vous relisez et modifiez avant d'envoyer, ou vous laissez partir les relances chaque matin.</p>
        </div>
        <article className="courrier">
          <dl>
            <dt>De</dt>
            <dd>{ARTISAN_DEMO.entreprise}</dd>
            <dt>À</dt>
            <dd>
              {devis.client.prenom} {devis.client.nom}
            </dd>
            <dt>Objet</dt>
            <dd>
              <strong>{exemple.objet}</strong>
            </dd>
          </dl>
          <p>{exemple.texte}</p>
        </article>
      </section>

      <section id="video">
        <h2>L'outil en 34 secondes</h2>
        <video src="/demo.mp4" poster="/demo.jpg" controls playsInline preload="metadata" />
      </section>

      <section>
        <h2>Ce que les relances rapportent</h2>
        <Rapport s={s} />
        <p className="muted petit">
          Sur les {s.total} devis fictifs de la démo : {formatPercent(s.partApresRelance)} des réponses arrivent après au moins une relance.
          Ce sont des données de démonstration, pas un résultat mesuré chez un client.
        </p>
      </section>

      <section>
        <h2>Vos clients ne sont jamais harcelés</h2>
        <dl className="garanties">
          {GARANTIES.map(([titre, texte]) => (
            <div key={titre}>
              <dt>{titre}</dt>
              <dd className="muted">{texte}</dd>
            </div>
          ))}
        </dl>
        <p>
          <a href="/fonctionnement">Cadre légal, données et limites actuelles</a>
        </p>
      </section>

      <section className="appel bande">
        <h2>Testez ÉchoDevis sur vos vrais devis</h2>
        <p>L'outil est en phase de test. Les tarifs seront fixés avec les premiers artisans qui l'utilisent.</p>
        <div className="actions">
          <a className="btn clair" href="mailto:yannmoukoulou@yahoo.com?subject=Tester%20%C3%89choDevis">
            Demander un accès
          </a>
          <a className="btn contour" href="/demo">
            Essayer la démo
          </a>
        </div>
      </section>

      <PiedDePage />
    </div>
  );
}
