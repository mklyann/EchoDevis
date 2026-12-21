import { todayIso } from "./lib/dates";
import { formatPercent } from "./lib/format";
import { genererDemo, ARTISAN_DEMO } from "./lib/demo";
import { statistiques } from "./lib/stats";
import { relanceModele } from "./lib/modeles";
import { CALENDRIER } from "./lib/relances";
import Cadre from "./components/Cadre";
import { Rapport } from "./components/TableauDeBord";
import PiedDePage from "./components/PiedDePage";

const demo = genererDemo(todayIso());
const s = statistiques(demo);
const exemple = relanceModele(demo.find((d) => d.statut === "en_attente") ?? demo[0], 1, ARTISAN_DEMO);

const ETAPES = [
  ["Le devis part", "Vous l'ajoutez en quelques secondes : client, travaux, montant, et son accord pour être recontacté."],
  [`J+${CALENDRIER.join(", J+")}`, "Sans réponse, une relance personnalisée est préparée à chaque étape, au ton d'un artisan qui écrit lui-même."],
  ["Le client répond", "Vous cliquez sur « Le client a répondu » et la séquence s'arrête : il ne reçoit plus rien. S'il clique sur le lien de désinscription, elle s'arrête toute seule."],
  ["Vous voyez le résultat", "Devis relancés, réponses obtenues, devis signés grâce aux relances."],
];

export default function Accueil() {
  return (
    <div className="app accueil">
      <header className="entete">
        <img className="logo" src="/logo.png" alt="ÉchoDevis" />
        <a className="btn" href="/demo">
          Essayer la démo
        </a>
      </header>

      <section className="hero">
        <h1>Beaucoup de devis restent sans réponse parce que personne ne relance le client.</h1>
        <p className="accroche">
          ÉchoDevis repère les devis en attente et rédige des relances au ton humain, envoyées sous le nom, le logo et la couleur de
          l'artisan. Un clic quand le client répond, et la séquence s'arrête. Pour les artisans du bâtiment.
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
        <video src="/demo.mp4" controls playsInline preload="metadata" />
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
        <Rapport s={s} />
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

      <section>
        <h2>Tarifs</h2>
        <p>
          ÉchoDevis est en phase de test. Les tarifs seront fixés avec les premiers artisans qui l'utilisent : pour en faire partie,{" "}
          <a href="mailto:yannmoukoulou@yahoo.com">écrivez-moi</a>.
        </p>
      </section>

      <PiedDePage />
    </div>
  );
}
