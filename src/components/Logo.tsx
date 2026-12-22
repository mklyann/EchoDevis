import logo from "../logo.webp";

// Intégré au code et avec ses dimensions : il s'affiche en même temps que la page, sans la décaler.
export default function Logo({ lien = true }: { lien?: boolean }) {
  const image = <img className="logo" src={logo} width={312} height={97} alt={lien ? "ÉchoDevis, retour à l'accueil" : "ÉchoDevis"} />;
  return lien ? <a href="/">{image}</a> : image;
}
