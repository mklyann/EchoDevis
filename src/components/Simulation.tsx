import { useEffect, useState } from "react";
import { Devis } from "../lib/types";
import { addDays, formatDate, todayIso } from "../lib/dates";
import { formatEuros } from "../lib/format";
import { ID_SIMULATION, lienDesinscription, relanceModele } from "../lib/modeles";
import { ARTISAN_DEMO } from "../lib/demo";
import { CALENDRIER } from "../lib/relances";
import Sequence, { Etape } from "./Sequence";

const envoi = addDays(todayIso(), -4);

export const DEVIS_EXEMPLE: Devis = {
  id: ID_SIMULATION,
  numero: "D-2026-0200",
  client: { prenom: "Nadia", nom: "Lopez", email: "nadia.lopez@exemple.fr", ville: "Villeurbanne" },
  travaux: "Remplacement d'un chauffe-eau électrique 200 L",
  montant: 1640,
  dateEnvoi: envoi,
  statut: "en_attente",
  relances: [],
};

const devis = DEVIS_EXEMPLE;
const lien = lienDesinscription(devis.id);

function message(numero: number) {
  const [avant] = relanceModele(devis, numero, ARTISAN_DEMO).texte.split(lien);
  return (
    <>
      {avant}
      <a href={lien} target="_blank" rel="noreferrer">
        {lien}
      </a>
    </>
  );
}

const le = (jour: number) => formatDate(addDays(envoi, jour));

const ETAPES: Etape[] = [
  { jour: "J0", titre: `Devis envoyé le ${le(0)}`, texte: `${devis.client.prenom} ${devis.client.nom}, chauffe-eau électrique 200 L, ${formatEuros(devis.montant)}` },
  { jour: `J+${CALENDRIER[0]}`, titre: `Première relance, le ${le(CALENDRIER[0])}`, texte: "Pas de réponse au devis.", message: message(1) },
  { jour: `J+${CALENDRIER[1]}`, titre: `Deuxième relance, le ${le(CALENDRIER[1])}`, texte: "Toujours rien.", message: message(2) },
  { jour: "J+4", titre: "Nadia répond", texte: "« Désolée, j'étais en déplacement. C'est d'accord, vous pourriez passer la semaine prochaine ? »", etat: "reponse" },
  { jour: `J+${CALENDRIER[2]}`, titre: "Dernière relance", texte: "Annulée : l'artisan a cliqué sur « Devis accepté », la séquence s'arrête.", etat: "annulee" },
];

export default function Simulation({ onFermer }: { onFermer: () => void }) {
  const [vues, setVues] = useState(1);

  useEffect(() => {
    if (vues >= ETAPES.length) return;
    const t = setTimeout(() => setVues((n) => n + 1), 1400);
    return () => clearTimeout(t);
  }, [vues]);

  return (
    <section className="simulation">
      <div className="barre">
        <h2>Une séquence en accéléré</h2>
        <div className="actions">
          <button className="btn contour" onClick={() => setVues(1)}>
            Rejouer
          </button>
          <button className="btn contour" onClick={onFermer}>
            Fermer
          </button>
        </div>
      </div>
      <div aria-live="polite">
        <Sequence etapes={ETAPES.slice(0, vues)} />
      </div>
    </section>
  );
}
