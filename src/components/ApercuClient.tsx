import { useState } from "react";
import { ARTISAN_DEMO, COULEURS_DEMO, choisirCouleur, marqueDemo } from "../lib/demo";
import { courrielHtml, pageArret } from "../lib/marque";
import { lienDesinscription, relanceModele } from "../lib/modeles";
import { DEVIS_EXEMPLE } from "./Simulation";

const { id, numero } = DEVIS_EXEMPLE;

// Sans bouton Fermer sur la page des agences, où l'on peut aussi changer le nom. Les deux cadres affichent le même HTML que l'envoi automatique et la page réelle.
export default function ApercuClient({ onFermer }: { onFermer?: () => void }) {
  const [marque, setMarque] = useState(marqueDemo);
  const message = relanceModele(DEVIS_EXEMPLE, 1, { ...ARTISAN_DEMO, entreprise: marque.nom });

  function choisir(couleur: string) {
    choisirCouleur(couleur);
    setMarque({ ...marqueDemo(), nom: marque.nom });
  }

  return (
    <section className="apercu">
      <div className="barre">
        <h2>Ce que voit votre client</h2>
        {onFermer ? (
          <button className="btn discret" onClick={onFermer}>
            Fermer
          </button>
        ) : (
          <button
            className="btn discret"
            onClick={() => {
              choisirCouleur(COULEURS_DEMO[0]);
              setMarque(marqueDemo());
            }}
          >
            Recommencer
          </button>
        )}
      </div>
      <p>
        {onFermer
          ? "Le nom, le logo et la couleur sont ceux de votre entreprise. Changez la couleur pour voir le rendu."
          : "Changez le nom et la couleur : l'e-mail et la page de désinscription suivent."}
      </p>
      {!onFermer && (
        <label className="nom-marque">
          Nom de l'entreprise cliente
          <input value={marque.nom} maxLength={60} onChange={(e) => setMarque({ ...marque, nom: e.target.value })} />
        </label>
      )}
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
        L'e-mail prend cette forme quand ÉchoDevis l'envoie. Envoyé depuis votre messagerie, il part en texte simple, à votre nom.{" "}
        <a href={lienDesinscription(id)} target="_blank" rel="noreferrer">
          Essayer la page de désinscription
        </a>
      </p>
    </section>
  );
}
