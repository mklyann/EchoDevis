import { useEffect, useState } from "react";
import LogoClient from "./LogoClient";
import { Coupe, SANS_COUPE, TAILLE_MAX_LOGO, ouvrirLogo, rogner } from "../lib/logo";

// Un nouveau fichier (PNG en adresse data:), une adresse saisie, ou rien.
export type ChoixLogo = { fichier?: string; url: string };

const COTES: [keyof Coupe, string][] = [
  ["gauche", "À gauche"],
  ["droite", "À droite"],
  ["haut", "En haut"],
  ["bas", "En bas"],
];

export default function ChampLogo({ choix, onChoix }: { choix: ChoixLogo; onChoix: (choix: ChoixLogo) => void }) {
  const [image, setImage] = useState<HTMLCanvasElement | null>(null);
  const [coupe, setCoupe] = useState<Coupe>(SANS_COUPE);
  const [erreur, setErreur] = useState("");
  const apercu = choix.fichier ?? choix.url;
  // L'adresse d'un logo déposé est la nôtre : inutile de la montrer.
  const depose = choix.url.includes("/api/logo?");

  useEffect(() => {
    if (image) onChoix({ url: "", fichier: rogner(image, coupe) });
    // onChoix change à chaque rendu : seuls l'image et le recadrage comptent.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [image, coupe]);

  async function lire(fichier?: File) {
    if (!fichier) return;
    setErreur("");
    try {
      const lu = await ouvrirLogo(fichier);
      setCoupe(lu.coupe);
      setImage(lu.image);
    } catch (e) {
      setErreur((e as Error).message);
    }
  }

  return (
    <fieldset className="modes">
      <legend>Logo (facultatif)</legend>
      {apercu && (
        <p className="apercu-logo">
          <LogoClient url={apercu} sinon={<span className="muted petit">Aucune image à cette adresse pour l'instant.</span>} />
        </p>
      )}
      <label className="fichier">
        <input
          type="file"
          className="cache"
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          onChange={(e) => {
            lire(e.target.files?.[0]);
            // Le même fichier peut être choisi deux fois de suite.
            e.target.value = "";
          }}
        />
        <span className="btn discret">{apercu ? "Changer de logo" : "Choisir un fichier"}</span>
      </label>
      {apercu && (
        <button
          type="button"
          className="lien"
          onClick={() => {
            setImage(null);
            onChoix({ url: "" });
          }}
        >
          Retirer le logo
        </button>
      )}
      <div role="alert">{erreur && <p className="erreur">{erreur}</p>}</div>
      <p className="muted petit">
        {`PNG, JPG, WebP ou SVG, ${TAILLE_MAX_LOGO} Mo au plus. `}Un fond transparent ou blanc rend mieux dans les e-mails. Sans logo, votre nom et votre
        couleur suffisent.
      </p>
      {image ? (
        <div className="recadrage">
          <p>Recadrer</p>
          {COTES.map(([cote, texte]) => (
            <label key={cote}>
              {texte}
              <input type="range" min={0} max={0.45} step={0.005} value={coupe[cote]} onChange={(e) => setCoupe({ ...coupe, [cote]: Number(e.target.value) })} />
            </label>
          ))}
        </div>
      ) : (
        <label className="adresse-logo">
          Ou l'adresse d'une image en ligne
          <input type="url" value={depose ? "" : choix.url} placeholder="https://" onChange={(e) => onChoix({ url: e.target.value })} />
        </label>
      )}
    </fieldset>
  );
}
