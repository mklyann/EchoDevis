import { useEffect } from "react";
import { useDevis } from "./useDevis";
import { ARTISAN_DEMO } from "./lib/demo";
import { ID_SIMULATION } from "./lib/modeles";

// Ce que voit le client quand il clique sur le lien d'une relance de la démo.
export default function DemoDesinscription() {
  const { devis, desinscrire } = useDevis();
  const id = new URLSearchParams(location.search).get("d") ?? "";
  const trouve = devis.find((d) => d.id === id);

  useEffect(() => {
    if (trouve && !trouve.desinscrit) desinscrire(id);
  }, [id, trouve]);

  const valide = trouve || id === ID_SIMULATION;

  return (
    <div className="app etroit">
      <h1>{valide ? ARTISAN_DEMO.entreprise : "Désinscription"}</h1>
      <p>
        {valide
          ? `C'est noté : vous ne recevrez plus de relance au sujet du devis${trouve ? ` ${trouve.numero}` : ""}.`
          : "Ce devis n'est pas dans cette démo. Les devis ajoutés restent dans le navigateur où ils ont été créés."}
      </p>
      <footer className="pied muted petit">
        <img className="logo" src="/logo.png" alt="ÉchoDevis" />
        <p>ÉchoDevis envoie les relances de devis pour le compte des artisans.</p>
        <p>
          {trouve && "Dans la démo, ce devis vient de sortir de la file et il est marqué « désinscrit ». "}
          <a href="/demo">Retour à la démo</a>
        </p>
      </footer>
    </div>
  );
}
