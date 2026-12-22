import { useEffect, useRef } from "react";
import { todayIso } from "./lib/dates";
import { nomClient } from "./lib/format";
import { echeances } from "./lib/relances";
import { genererDemo, ARTISAN_DEMO, SANS_ACCORD } from "./lib/demo";
import { statistiques } from "./lib/stats";
import { ID_SIMULATION, desinscription, lienDesinscription, relanceModele } from "./lib/modeles";
import { Rapport } from "./components/TableauDeBord";
import Logo from "./components/Logo";
import { DEMANDE_ACCES } from "./lib/contact";
import PiedDePage from "./components/PiedDePage";
import Sequence from "./components/Sequence";

const demo = genererDemo(todayIso());
const s = statistiques(demo);
const devis = demo.find((d) => d.statut === "en_attente") ?? demo[0];
const exemple = relanceModele(devis, 1, ARTISAN_DEMO);

const ETAPES = [
  ["Ajouter vos devis", "Un par un, ou tous d'un coup avec un fichier CSV."],
  ["Relire et envoyer", "Le message du jour est déjà écrit. Vous le modifiez si besoin."],
  ["Signaler la réponse", "Un clic, et le client ne reçoit plus rien."],
];

const lienDemo = (vue: string, q = "") => `/demo?${new URLSearchParams({ vue, q })}`;
const decalee = echeances(demo, todayIso()).find((e) => e.decalee);

const PREUVES = [
  ["Pas d'accord, pas de relance", "Un devis enregistré sans l'accord du client n'est jamais relancé, même s'il vient d'un import.", "Voir un devis sans accord", lienDemo("devis", nomClient({ client: SANS_ACCORD }))],
  ["Le client arrête quand il veut", "Pour ce devis ou pour tous, sur une page au nom de votre entreprise. Il confirme lui-même : un antivirus qui ouvre le lien n'arrête rien.", "Essayer la désinscription", lienDesinscription(ID_SIMULATION)],
  ["Une relance par jour au plus", "Un client qui a deux devis reçoit la seconde relance le lendemain. La prochaine date est toujours affichée.", "Voir une relance décalée", lienDemo("relances", decalee && nomClient(decalee.devis))],
  ["Un journal de tout ce qui part", "Manuel ou automatique, envoyé, refusé ou arrêté. Il survit à la suppression d'un devis et s'exporte en CSV.", "Ouvrir le journal", lienDemo("journal")],
];

export default function Accueil() {
  const video = useRef<HTMLVideoElement>(null);

  // Rien n'est téléchargé avant que la vidéo soit à moitié visible. Sans le son, sinon les navigateurs refusent la lecture.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const vue = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        vue.disconnect();
        video.current?.play().catch(() => {});
      },
      { threshold: 0.5 },
    );
    vue.observe(video.current!);
    return () => vue.disconnect();
  }, []);

  return (
    <div className="app accueil">
      <header className="entete">
        <Logo lien={false} />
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
        <h1>Vos devis obtiennent enfin une réponse.</h1>
        <p className="accroche">
          ÉchoDevis repère vos devis en attente et prépare les relances à votre nom. Pour les artisans du bâtiment.
        </p>
        <div className="actions">
          <a className="btn clair" href="/demo">
            Essayer la démo<span className="large">, sans compte</span>
          </a>
          <a className="btn contour" href="#video">
            Voir la vidéo
          </a>
        </div>
        <p className="preuve">Gratuit pendant la phase de test, puis 19 €/mois, sans engagement.</p>
        <Sequence />
      </section>

      <p className="constat">
        Beaucoup de devis restent sans réponse parce que personne ne relance le client. Ici, la relance est déjà écrite.
      </p>

      <section className="reste">
        <h2>Ce qu'il vous reste à faire</h2>
        <ol>
          {ETAPES.map(([titre, texte]) => (
            <li key={titre}>
              <h3>{titre}</h3>
              <p className="muted">{texte}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="exemple">
        <div>
          <h2>Ce que reçoit votre client</h2>
          <p>
            Un message court, qui reprend son devis et ses travaux. Vous le relisez avant de l'envoyer, ou vous laissez partir les relances
            chaque matin, avec votre logo et votre couleur.
          </p>
        </div>
        <article className="courrier">
          <dl>
            <dt>De</dt>
            <dd>{ARTISAN_DEMO.entreprise}</dd>
            <dt>À</dt>
            <dd>
              {`${devis.client.prenom} ${devis.client.nom}`}
            </dd>
            <dt>Objet</dt>
            <dd>
              <strong>{exemple.objet}</strong>
            </dd>
          </dl>
          <p>
            {exemple.texte.replace(desinscription(devis.id), "")}
            <a href={lienDesinscription(devis.id)}>Se désinscrire</a>
          </p>
        </article>
      </section>

      <section id="video">
        <h2>L'outil en 34 secondes</h2>
        <video ref={video} src="/demo.mp4" poster="/demo.jpg" controls muted playsInline preload="none" />
      </section>

      <section>
        <h2>Ce que les relances rapportent</h2>
        <Rapport s={s} />
        <p className="muted petit">
          Sur les {s.total} devis fictifs de la démo : {s.reponsesApresRelance} des {s.reponses} réponses arrivent après au moins une relance.
          Ce sont des données de démonstration, pas un résultat mesuré chez un client.
        </p>
      </section>

      <section>
        <h2>Sans l'accord de votre client, rien ne part</h2>
        <dl className="garanties preuves">
          {PREUVES.map(([titre, texte, action, lien]) => (
            <div key={titre}>
              <dt>{titre}</dt>
              <dd className="muted">{texte}</dd>
              <dd>
                <a href={lien}>{action}</a>
              </dd>
            </div>
          ))}
        </dl>
        <p>
          <a href="/confiance">Accord, données et IA : comment ça marche</a>
        </p>
      </section>

      <section className="deux">
        <div>
          <h2>Vous gardez la main</h2>
          <p>
            Par défaut, vous validez chaque relance : le message complet s'affiche, vous le modifiez, et rien ne part sans votre clic. L'envoi
            automatique est un choix, que vous pouvez annuler à tout moment.
          </p>
          <p>
            <a href="/demo">Valider une relance dans la démo</a>
          </p>
        </div>
        <div>
          <h2>Vous êtes une agence ?</h2>
          <p>Proposez la relance de devis à vos clients artisans, sous leur marque et à votre prix.</p>
          <p>
            <a href="/agences">Voir l'offre pour les agences</a>
          </p>
        </div>
      </section>

      <section className="appel bande">
        <h2>Gratuit pendant la phase de test</h2>
        <p>Puis 19 € par mois, sans engagement.</p>
        <div className="actions">
          <a className="btn clair" href={DEMANDE_ACCES}>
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
