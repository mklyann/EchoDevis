import { CSSProperties, ReactNode } from "react";
import courrielAvif from "../captures/courriel.avif";
import courriel from "../captures/courriel.webp";
import demoAvif from "../captures/demo.avif";
import demo from "../captures/demo.webp";
import desinscriptionAvif from "../captures/desinscription.avif";
import desinscription from "../captures/desinscription.webp";
import signatureAvif from "../captures/signature.avif";
import signature from "../captures/signature.webp";

// Captures de la démo, prises à la largeur d'un téléphone et enregistrées en grand : le texte reste lisible sur tous les écrans.
// legende : affichée au-dessus d'une image qui mène à la vraie page.
// coupe : hauteur montrée quand la carte ne prend que le haut de l'image, entre deux éléments.
const IMAGES: Record<"courriel" | "demo" | "desinscription" | "signature", { avif: string; webp: string; largeur: number; hauteur: number; alt: string; legende?: string; coupe?: number }> = {
  courriel: { avif: courrielAvif, webp: courriel, largeur: 440, hauteur: 665, alt: "L'e-mail de relance reçu par le client, au nom de l'entreprise de démonstration" },
  demo: { avif: demoAvif, webp: demo, largeur: 390, hauteur: 720, coupe: 279, alt: "La liste des relances à envoyer dans la démo" },
  desinscription: {
    avif: desinscriptionAvif, webp: desinscription, largeur: 320, hauteur: 579, legende: "Image d'exemple",
    alt: "La page de désinscription, avec le choix d'arrêter pour ce devis ou pour tous",
  },
  signature: {
    avif: signatureAvif, webp: signature, largeur: 320, hauteur: 839, legende: "Image d'exemple, extrait",
    alt: "La page de signature : le devis, le nom à écrire, l'accord à cocher et le bouton",
  },
};

// Jamais chargées avant d'approcher de l'écran. Avec un lien, toute l'image mène à la vraie page.
export default function Capture({ nom, lien, children }: { nom: keyof typeof IMAGES; lien?: string; children: ReactNode }) {
  const { avif, webp, largeur, hauteur, alt, legende, coupe } = IMAGES[nom];
  const image = (
    <picture>
      <source srcSet={avif} type="image/avif" />
      <img src={webp} width={largeur} height={hauteur} loading="lazy" decoding="async" alt={alt} />
    </picture>
  );
  return (
    <figure className="capture" style={coupe ? ({ "--coupe": `${coupe}px` } as CSSProperties) : undefined}>
      {lien ? (
        <>
          <p className="legende">{legende}</p>
          <a href={lien}>
            {image}
            <span className="appel-cadre">{children}</span>
          </a>
        </>
      ) : (
        <>
          {image}
          <figcaption>{children}</figcaption>
        </>
      )}
    </figure>
  );
}
