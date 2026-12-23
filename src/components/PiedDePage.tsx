import { CONTACT } from "../lib/contact";
import Logo from "./Logo";

export default function PiedDePage() {
  return (
    <footer className="pied">
      <div>
        <Logo surMarine />
        <p>
          Conçu par <a href="https://yannmoukoulou.com">Yann Moukoulou</a>, <a href="https://linkedin.com/in/yann-moukoulou">LinkedIn</a>
        </p>
        <p>
          <a href={`mailto:${CONTACT}`}>{CONTACT}</a>
        </p>
      </div>
      <nav aria-label="Pied de page">
        <a href="/tarifs">Tarifs</a>
        <a href="/guides">Guides de relance</a>
        <a href="/agences">Pour les agences</a>
        <a href="/confiance">Confiance</a>
        <a href="/fonctionnement">Fonctionnement et données</a>
        <a href="/mentions-legales">Mentions légales</a>
        <a href="/cgu">Conditions d'utilisation</a>
        <a href="/confidentialite">Confidentialité</a>
        <a href="https://github.com/mklyann/EchoDevis">Code source</a>
      </nav>
    </footer>
  );
}
