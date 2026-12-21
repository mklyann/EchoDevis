import { todayIso } from "./lib/dates";
import { formatEuros, formatPercent } from "./lib/format";
import { genererDemo, ARTISAN_DEMO } from "./lib/demo";
import { statistiques } from "./lib/stats";
import { relanceModele } from "./lib/modeles";
import { CALENDRIER } from "./lib/relances";
import Cadre from "./components/Cadre";

const demo = genererDemo(todayIso());
const s = statistiques(demo);
const exemple = relanceModele(demo.find((d) => d.statut === "en_attente") ?? demo[0], 1, ARTISAN_DEMO);

const ETAPES = [
  ["Le devis part", "Vous l'ajoutez, ou il arrive de votre logiciel de devis."],
  [`J+${CALENDRIER.join(", J+")}`, "Sans réponse, une relance personnalisée est préparée à chaque étape, au ton d'un artisan qui écrit lui-même."],
  ["Le client répond", "La séquence s'arrête aussitôt. Il ne reçoit plus rien."],
  ["Vous voyez le résultat", "Devis relancés, réponses obtenues, devis signés grâce aux relances."],
];

export default function Accueil() {
  return (
    <div className="app accueil">
      <header className="entete">
        <strong className="logo">Relance de devis</strong>
        <a className="btn" href="/demo">
          Essayer la démo
        </a>
      </header>

      <section className="hero">
        <h1>Beaucoup de devis restent sans réponse parce que personne ne relance le client.</h1>
        <p className="accroche">
          Relance de devis repère les devis en attente, rédige des relances au ton humain et s'arrête dès que le client répond. Pour les
          artisans du bâtiment, et en marque blanche pour les agences qui les accompagnent.
        </p>
        <div className="actions">
          <a className="btn" href="/demo">
            Essayer la démo, sans compte
          </a>
          <a className="btn discret" href="#video">
            Voir la vidéo
          </a>
        </div>
      </section>

      <section id="video">
        <video src="/demo.mp4" controls muted playsInline preload="metadata" />
      </section>

      <section>
        <h2>Comment ça marche</h2>
        <ol className="etapes-accueil">
          {ETAPES.map(([titre, texte]) => (
            <li key={titre}>
              <strong>{titre}</strong>
              <p className="muted">{texte}</p>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h2>Ce que les relances rapportent</h2>
        <div className="rapport">
          <span>
            <strong>{s.relances}</strong> devis relancés
          </span>
          <span>
            <strong>{s.reponsesApresRelance}</strong> réponses obtenues grâce à une relance
          </span>
          <span>
            <strong>{s.signesApresRelance}</strong> devis signés après relance, soit <strong>{formatEuros(s.montantApresRelance)}</strong>
          </span>
        </div>
        <p className="muted petit">
          Sur les {s.total} devis fictifs de la démo : {formatPercent(s.partApresRelance)} des réponses arrivent après au moins une relance.
          Ce sont des données de démonstration, pas un résultat mesuré chez un client.
        </p>
      </section>

      <section>
        <h2>Un exemple de relance</h2>
        <blockquote>{exemple.texte}</blockquote>
      </section>

      <Cadre />

      <footer className="muted petit">
        Projet open source : <a href="https://github.com/mklyann/relance-devis">github.com/mklyann/relance-devis</a>
      </footer>
    </div>
  );
}
