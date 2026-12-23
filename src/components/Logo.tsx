import logo from "../logo.webp";
import logoMarine from "../logo-marine.webp";

// Intégré au code et avec ses dimensions : il s'affiche en même temps que la page, sans la décaler.
export default function Logo({ lien = true, surMarine = false }: { lien?: boolean; surMarine?: boolean }) {
  const image = <img className="logo" src={surMarine ? logoMarine : logo} width={312} height={97} alt={lien ? "ÉchoDevis, retour à l'accueil" : "ÉchoDevis"} />;
  return lien ? <a href="/">{image}</a> : image;
}
