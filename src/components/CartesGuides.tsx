import { GUIDES, Guide } from "../lib/guides";
import Icone, { NomIcone } from "./Icone";

export default function CartesGuides({ sauf }: { sauf?: Guide }) {
  return (
    <ul className="cartes guides">
      {GUIDES.filter((g) => g !== sauf).map((g) => (
        <li key={g.slug} className="bloc">
          <Icone nom={g.slug as NomIcone} />
          <h3>
            <a href={`/guides/${g.slug}`}>{g.titre}</a>
          </h3>
          <p className="muted">{g.resume}</p>
          <span className="fleche" aria-hidden="true">
            →
          </span>
        </li>
      ))}
    </ul>
  );
}
