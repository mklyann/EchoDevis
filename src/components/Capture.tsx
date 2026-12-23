import { ReactNode } from "react";
import courrielAvif from "../captures/courriel.avif";
import courriel from "../captures/courriel.webp";
import demoAvif from "../captures/demo.avif";
import demo from "../captures/demo.webp";
import desinscriptionAvif from "../captures/desinscription.avif";
import desinscription from "../captures/desinscription.webp";
import signatureAvif from "../captures/signature.avif";
import signature from "../captures/signature.webp";

const IMAGES = {
  courriel: [courrielAvif, courriel, "L'e-mail de relance reçu par le client, au nom de l'entreprise de démonstration"],
  demo: [demoAvif, demo, "La liste des relances à envoyer dans la démo"],
  desinscription: [desinscriptionAvif, desinscription, "La page de désinscription, avec le choix d'arrêter pour ce devis ou pour tous"],
  signature: [signatureAvif, signature, "Le haut de la page de signature : le devis, son montant et le lien vers le PDF"],
};

// Captures de la démo, 390 × 720 affichés au double pour les écrans fins. Jamais chargées avant d'approcher de l'écran.
export default function Capture({ nom, children }: { nom: keyof typeof IMAGES; children: ReactNode }) {
  const [avif, webp, alt] = IMAGES[nom];
  return (
    <figure className="capture">
      <picture>
        <source srcSet={avif} type="image/avif" />
        <img src={webp} width={390} height={720} loading="lazy" decoding="async" alt={alt} />
      </picture>
      <figcaption>{children}</figcaption>
    </figure>
  );
}
