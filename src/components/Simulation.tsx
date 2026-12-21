import { useEffect, useState } from "react";
import { Devis } from "../lib/types";
import { addDays, formatDate, todayIso } from "../lib/dates";
import { formatEuros } from "../lib/format";
import { ID_SIMULATION, lienDesinscription, relanceModele } from "../lib/modeles";
import { ARTISAN_DEMO } from "../lib/demo";
import { CALENDRIER } from "../lib/relances";

const envoi = addDays(todayIso(), -4);

const devis: Devis = {
  id: ID_SIMULATION,
  numero: "D-2026-0200",
  client: { prenom: "Nadia", nom: "Lopez", email: "nadia.lopez@exemple.fr", ville: "Villeurbanne" },
  travaux: "Remplacement d'un chauffe-eau électrique 200 L",
  montant: 1640,
  dateEnvoi: envoi,
  statut: "en_attente",
  relances: [],
};

const lien = lienDesinscription(devis.id);

const ETAPES: { jour: number; titre: string; texte?: string; fin?: boolean }[] = [
  { jour: 0, titre: `Devis ${devis.numero} envoyé à ${devis.client.prenom} ${devis.client.nom} : ${devis.travaux.charAt(0).toLowerCase() + devis.travaux.slice(1)}, ${formatEuros(devis.montant)}` },
  { jour: CALENDRIER[0], titre: "Pas de réponse : première relance envoyée", texte: relanceModele(devis, 1, ARTISAN_DEMO).texte },
  { jour: CALENDRIER[1], titre: "Toujours rien : deuxième relance envoyée", texte: relanceModele(devis, 2, ARTISAN_DEMO).texte },
  {
    jour: 4,
    titre: "La cliente répond, l'artisan clique sur « Accepté »",
    texte: "Bonjour Monsieur Morel,\n\nDésolée, j'étais en déplacement. C'est d'accord pour le devis, vous pourriez passer la semaine prochaine ?\n\nNadia Lopez",
  },
  { jour: 4, titre: `Séquence arrêtée : la relance prévue à J+${CALENDRIER[2]} est annulée, le devis passe en « Accepté »`, fin: true },
];

export default function Simulation({ onFermer }: { onFermer: () => void }) {
  const [vues, setVues] = useState(1);

  useEffect(() => {
    if (vues >= ETAPES.length) return;
    const t = setTimeout(() => setVues((n) => n + 1), 1600);
    return () => clearTimeout(t);
  }, [vues]);

  return (
    <section className="simulation" aria-live="polite">
      <div className="barre">
        <strong>Une séquence de relance, accélérée</strong>
        <div className="actions">
          <button className="btn discret" onClick={() => setVues(1)}>
            Rejouer
          </button>
          <button className="btn discret" onClick={onFermer}>
            Fermer
          </button>
        </div>
      </div>
      <ol className="etapes">
        {ETAPES.slice(0, vues).map((e, i) => (
          <li key={i} className={e.fin ? "fin" : undefined}>
            <span className="muted petit">
              J+{e.jour}, {formatDate(addDays(envoi, e.jour))}
            </span>
            <p>{e.titre}</p>
            {e.texte && (
              <blockquote>
                {e.texte.split(lien)[0]}
                {e.texte.includes(lien) && (
                  <a href={lien} target="_blank" rel="noreferrer">
                    {lien}
                  </a>
                )}
              </blockquote>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
