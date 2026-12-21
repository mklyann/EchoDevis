import { useEffect } from "react";
import { useDevis } from "./useDevis";
import { ID_SIMULATION } from "./lib/modeles";

// Ce que voit le client quand il clique sur le lien d'une relance de la démo.
export default function DemoDesinscription() {
  const { devis, desinscrire } = useDevis();
  const id = new URLSearchParams(location.search).get("d") ?? "";
  const trouve = devis.find((d) => d.id === id);

  useEffect(() => {
    if (trouve && !trouve.desinscrit) desinscrire(id);
  }, [id, trouve]);

  return (
    <div className="app etroit">
      <h1>Désinscription</h1>
      {trouve || id === ID_SIMULATION ? (
        <p className="accroche">C'est noté : vous ne recevrez plus de relance au sujet de ce devis.</p>
      ) : (
        <p className="accroche">Ce devis n'est pas dans cette démo. Les devis ajoutés restent dans le navigateur où ils ont été créés.</p>
      )}
      <p className="muted petit">
        {trouve && `Démo : le devis ${trouve.numero} vient de sortir de la file, il est marqué « désinscrit » dans la liste. `}
        <a href="/demo">Retour à la démo</a>
      </p>
    </div>
  );
}
