import { useState } from "react";
import Dialogue from "./Dialogue";

type Demande = { titre: string; texte: string; action: string; onConfirmer: () => void };

// Remplace confirm() du navigateur, dont les boutons suivent la langue de l'appareil.
export function useConfirmation() {
  const [demande, setDemande] = useState<Demande | null>(null);
  const fermer = () => setDemande(null);

  const fenetre = demande && (
    <Dialogue titre={demande.titre} onFermer={fermer}>
      <p>{demande.texte}</p>
      <div className="boutons">
        <button className="btn discret" autoFocus onClick={fermer}>
          Annuler
        </button>
        <button
          className="btn"
          onClick={() => {
            fermer();
            demande.onConfirmer();
          }}
        >
          {demande.action}
        </button>
      </div>
    </Dialogue>
  );
  return { fenetre, confirmer: setDemande };
}
