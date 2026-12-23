import { CSSProperties, ReactNode } from "react";
import courrielAvif from "../captures/courriel.avif";
import courriel from "../captures/courriel.webp";
import demoAvif from "../captures/demo.avif";
import demo from "../captures/demo.webp";
import desinscriptionAvif from "../captures/desinscription.avif";
import desinscription from "../captures/desinscription.webp";
import desinscriptionMobileAvif from "../captures/desinscription-mobile.avif";
import desinscriptionMobile from "../captures/desinscription-mobile.webp";
import signatureAvif from "../captures/signature.avif";
import signature from "../captures/signature.webp";
import signatureMobileAvif from "../captures/signature-mobile.avif";
import signatureMobile from "../captures/signature-mobile.webp";
import Libelle from "./Libelle";

type Image = { avif: string; webp: string; largeur: number; hauteur: number };

// Captures de la démo, enregistrées au double pour les écrans fins. Sur mobile, une version prise à la largeur d'un téléphone garde un texte lisible.
// coupe : hauteur montrée quand la carte ne prend que le haut de l'image, entre deux éléments.
const IMAGES: Record<"courriel" | "demo" | "desinscription" | "signature", Image & { alt: string; mobile?: Image; coupe?: number }> = {
  courriel: { avif: courrielAvif, webp: courriel, largeur: 440, hauteur: 665, alt: "L'e-mail de relance reçu par le client, au nom de l'entreprise de démonstration" },
  demo: { avif: demoAvif, webp: demo, largeur: 390, hauteur: 720, coupe: 219, alt: "La liste des relances à envoyer dans la démo" },
  desinscription: {
    avif: desinscriptionAvif, webp: desinscription, largeur: 440, hauteur: 528,
    mobile: { avif: desinscriptionMobileAvif, webp: desinscriptionMobile, largeur: 320, hauteur: 579 },
    alt: "La page de désinscription, avec le choix d'arrêter pour ce devis ou pour tous",
  },
  signature: {
    avif: signatureAvif, webp: signature, largeur: 520, hauteur: 1392,
    mobile: { avif: signatureMobileAvif, webp: signatureMobile, largeur: 320, hauteur: 839 },
    alt: "La page de signature : le devis, le nom à écrire, l'accord à cocher et le bouton",
  },
};

const PETIT = "(max-width: 760px)";

// Jamais chargées avant d'approcher de l'écran. Avec un lien, toute l'image mène à la vraie page.
export default function Capture({ nom, lien, children }: { nom: keyof typeof IMAGES; lien?: string; children: ReactNode }) {
  const { avif, webp, largeur, hauteur, alt, mobile, coupe } = IMAGES[nom];
  const image = (
    <picture>
      {mobile && <source media={PETIT} srcSet={mobile.avif} type="image/avif" width={mobile.largeur} height={mobile.hauteur} />}
      {mobile && <source media={PETIT} srcSet={mobile.webp} width={mobile.largeur} height={mobile.hauteur} />}
      <source srcSet={avif} type="image/avif" />
      <img src={webp} width={largeur} height={hauteur} loading="lazy" decoding="async" alt={alt} />
    </picture>
  );
  return (
    <figure className="capture" style={coupe ? ({ "--coupe": `${coupe}px` } as CSSProperties) : undefined}>
      {lien ? (
        <a href={lien}>
          <span className="barre-cadre">
            {nom === "signature" ? <Libelle long="Image d'exemple" court="Image d'exemple, extrait" /> : "Image d'exemple"}
          </span>
          {image}
          <span className="appel-cadre">{children}</span>
        </a>
      ) : (
        <>
          {image}
          <figcaption>{children}</figcaption>
        </>
      )}
    </figure>
  );
}
