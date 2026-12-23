import { PLAFOND_JOUR } from "../lib/relances";
import Icone, { NomIcone } from "./Icone";

export const PLAFOND = `${PLAFOND_JOUR} e-mails de relance par jour et par entreprise, devis d'essai compris. Cette limite protège la qualité des envois pour tous, et aucune option payante ne la relève.`;

const LIMITES: [string, string, NomIcone][] = [
  ["Un plafond d'envoi quotidien", PLAFOND, "courrier"],
  ["Une signature encore à l'essai", "Seul un devis que vous vous adressez à vous-même se signe en ligne. Vos clients y auront accès après l'avis d'un juriste.", "signature"],
  ["Les réponses restent à signaler", "La réponse de votre client arrive dans votre boîte e-mail. ÉchoDevis ne la lit pas : un clic de votre part arrête les relances.", "reponse"],
  ["Ni scan ni photo", "L'import lit le texte d'un PDF créé par un logiciel. Un devis scanné ou photographié est refusé, il se saisit à la main.", "scan"],
];

export default function Limites() {
  return (
    <dl className="garanties preuves">
      {LIMITES.map(([titre, texte, icone]) => (
        <div key={titre}>
          <dt>
            <Icone nom={icone} />
            {titre}
          </dt>
          <dd className="muted">{texte}</dd>
        </div>
      ))}
    </dl>
  );
}
