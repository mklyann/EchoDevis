import { useState } from "react";
import { ARTISAN_DEMO, COULEURS_DEMO, choisirCouleur, marqueDemo } from "../lib/demo";
import { courrielHtml, pageArret } from "../lib/marque";
import { lienDesinscription, relanceModele } from "../lib/modeles";
import { DEVIS_EXEMPLE } from "./Simulation";

const { id, numero } = DEVIS_EXEMPLE;
const message = relanceModele(DEVIS_EXEMPLE, 1, ARTISAN_DEMO);

// Les deux cadres affichent le même HTML que l'envoi automatique et la page réelle.
export default function ApercuClient({ onFermer }: { onFermer: () => void }) {
  const [marque, setMarque] = useState(marqueDemo);

  function choisir(couleur: string) {
    choisirCouleur(couleur);
    setMarque({ ...marque, couleur });
  }

  return (
    <section className="apercu">
      <div className="barre">
        <h2>Ce que voit votre client</h2>
        <button className="btn discret" onClick={onFermer}>
          Fermer
        </button>
      </div>
      <p>Le nom, le logo et la couleur sont ceux de votre entreprise. Changez la couleur pour voir le rendu.</p>
      <div className="couleurs">
        {COULEURS_DEMO.map((c) => (
          <button key={c} style={{ background: c }} aria-label={`Couleur ${c}`} aria-pressed={c === marque.couleur} onClick={() => choisir(c)} />
        ))}
        <label>
          Autre couleur
          <input type="color" value={marque.couleur} onChange={(e) => choisir(e.target.value)} />
        </label>
      </div>
      <div className="cadres">
        <figure>
          <figcaption>L'e-mail de relance</figcaption>
          <iframe title="Aperçu de l'e-mail" sandbox="" srcDoc={courrielHtml(marque, message.texte, lienDesinscription(id))} />
        </figure>
        <figure>
          <figcaption>La page de désinscription</figcaption>
          <iframe title="Aperçu de la page de désinscription" sandbox="" srcDoc={pageArret(marque, { etape: "confirmer", numero })} />
        </figure>
      </div>
      <p className="muted petit">
        L'e-mail prend cette forme avec l'envoi automatique. Envoyé depuis votre messagerie, il part en texte simple, à votre nom.{" "}
        <a href={lienDesinscription(id)} target="_blank" rel="noreferrer">
          Essayer la page de désinscription
        </a>
      </p>
    </section>
  );
}
