import { useEffect, useRef } from "react";
import { todayIso } from "./lib/dates";
import { genererDemo, ARTISAN_DEMO } from "./lib/demo";
import { QUESTIONS } from "./lib/questions";
import { desinscription, lienDesinscription, relanceModele } from "./lib/modeles";
import Champ from "./components/Champ";
import EnTete from "./components/EnTete";
import CartesGuides from "./components/CartesGuides";
import Faq from "./components/Faq";
import { Appel } from "./components/Page";
import PiedDePage from "./components/PiedDePage";
import Limites from "./components/Limites";
import Preuves from "./components/Preuves";
import Sequence from "./components/Sequence";
import affiche from "./captures/affiche.webp";
import afficheCarree from "./captures/affiche-carree.webp";

const demo = genererDemo(todayIso());
const devis = demo.find((d) => d.statut === "en_attente") ?? demo[0];
const exemple = relanceModele(devis, 1, ARTISAN_DEMO);

const ETAPES = [
  ["Ajouter vos devis", "Déposez le PDF : ses informations se remplissent, vous les vérifiez. Ou tous d'un coup avec un fichier CSV."],
  ["Relire et envoyer", "Le message du jour est déjà écrit. Vous le modifiez si besoin."],
  ["Signaler la réponse", "Un clic, et le client ne reçoit plus rien."],
];

export default function Accueil() {
  const video = useRef<HTMLVideoElement>(null);
  // La vidéo carrée est choisie à l'ouverture, avec son affiche. Le HTML écrit d'avance n'en connaît aucune, pour ne pas en charger deux.
  const carree = typeof matchMedia === "undefined" ? undefined : matchMedia("(max-width: 760px)").matches;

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
      <EnTete chemin="/" />
      <main id="contenu" tabIndex={-1}>
        <section className="hero bande">
          <h1>La relance de devis qui obtient enfin une réponse.</h1>
          <p className="accroche">
            ÉchoDevis repère vos devis en attente et prépare les relances à votre nom. Pour les artisans du bâtiment.
          </p>
          <div className="actions">
            <a className="btn clair" href="/demo">
              Essayer la démo, sans compte
            </a>{" "}
            <a className="btn contour" href="#video">
              Voir la vidéo
            </a>
          </div>
          <p className="preuve">Gratuit pendant la phase de test, puis 19 €/mois, sans engagement. <a href="/tarifs">Comparer les prix</a></p>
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
              Un message court, qui reprend son devis et ses travaux. Vous le relisez avant l'envoi, ou vous confiez les relances du matin à
              ÉchoDevis, avec votre logo et votre couleur.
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
          <h2>ÉchoDevis en 45 secondes</h2>
          <div className={carree ? "lecteur carre" : "lecteur"}>
            <video
              ref={video}
              src={carree ? "/demo-mobile.mp4" : "/demo.mp4"}
              poster={carree === undefined ? undefined : carree ? afficheCarree : affiche}
              aria-label="Présentation d'ÉchoDevis en 45 secondes, sans paroles : tout est écrit à l'écran"
              controls
              muted
              playsInline
              preload="none"
            />
          </div>
          <p className="muted">Exemple fictif, sans paroles. Le son est coupé au départ.</p>
        </section>

        <Champ devis={demo} />

        <Preuves />

        <section>
          <h2>Ce qu'il faut savoir avant de commencer</h2>
          <Limites />
        </section>

        <section className="deux">
          <div>
            <h2>Vous gardez la main</h2>
            <p>
              Par défaut, vous validez chaque relance : le message complet s'affiche, vous le modifiez, et votre client ne reçoit rien sans votre clic. L'envoi
              automatique est un choix, que vous pouvez annuler à tout moment.
            </p>
            <p>
              <a href="/demo">Valider une relance dans la démo</a>
            </p>
          </div>
          <div>
            <h2>Vous êtes une agence ?</h2>
            <p>Proposez la relance de devis à vos clients artisans, avec leur nom, leur logo et leur couleur, à votre prix.</p>
            <p>
              <a href="/agences">Voir l'offre pour les agences</a>
            </p>
          </div>
        </section>

        <section>
          <h2>Des e-mails de relance à copier, par métier</h2>
          <p>Trois modèles par métier, les hésitations des clients et les erreurs à éviter. Ils sont gratuits, même sans utiliser ÉchoDevis.</p>
          <CartesGuides />
        </section>

        <Faq questions={QUESTIONS} />

        <Appel />
      </main>
      <PiedDePage />
    </div>
  );
}
