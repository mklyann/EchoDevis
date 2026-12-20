import { useState } from "react";
import { Artisan, Brouillon, Devis, Relance, Statut } from "../lib/types";
import { Action } from "../lib/relances";
import { formatDate } from "../lib/dates";
import { formatEuros } from "../lib/format";
import { mailto } from "../lib/modeles";
import { redigerRelance } from "../lib/redaction";

type Props = {
  file: { devis: Devis; action: Action }[];
  today: string;
  artisan: Artisan;
  onRelance: (id: string, relance: Relance) => void;
  onStatut: (id: string, statut: Statut) => void;
};

export default function FileRelances({ file, today, artisan, onRelance, onStatut }: Props) {
  const [brouillons, setBrouillons] = useState<Record<string, Brouillon>>({});
  const [enCours, setEnCours] = useState<Set<string>>(new Set());

  async function preparer(items: typeof file) {
    const todo = items.filter(({ devis, action }) => action.type === "relance" && !brouillons[devis.id]);
    setEnCours((s) => new Set([...s, ...todo.map((x) => x.devis.id)]));
    await Promise.all(
      todo.map(async ({ devis, action }) => {
        if (action.type !== "relance") return;
        const b = await redigerRelance(devis, action.numero, artisan);
        setBrouillons((all) => ({ ...all, [devis.id]: b }));
        setEnCours((s) => {
          const next = new Set(s);
          next.delete(devis.id);
          return next;
        });
      }),
    );
  }

  function modifier(id: string, champ: "objet" | "texte", valeur: string) {
    setBrouillons((all) => ({ ...all, [id]: { ...all[id], [champ]: valeur } }));
  }

  function envoyee(devis: Devis) {
    const b = brouillons[devis.id];
    onRelance(devis.id, { date: today, objet: b.objet, texte: b.texte });
    setBrouillons(({ [devis.id]: _, ...reste }) => reste);
  }

  if (file.length === 0) {
    return <p className="vide">Aucun devis à relancer aujourd'hui.</p>;
  }

  const relances = file.filter((x) => x.action.type === "relance");

  return (
    <section>
      <div className="barre">
        <p>
          {relances.length} relance{relances.length > 1 ? "s" : ""} à envoyer, {file.length - relances.length} devis à classer.
        </p>
        <button className="btn" onClick={() => preparer(file)} disabled={relances.every((x) => brouillons[x.devis.id])}>
          Préparer toutes les relances
        </button>
      </div>

      <ul className="file">
        {file.map(({ devis, action }) => {
          const b = brouillons[devis.id];
          return (
            <li key={devis.id} className="carte">
              <div className="carte-tete">
                <div>
                  <strong>
                    {devis.client.prenom} {devis.client.nom}
                  </strong>
                  <span className="muted"> {devis.client.ville}</span>
                  <p>
                    {devis.travaux}, {formatEuros(devis.montant)}
                  </p>
                  <p className="muted petit">
                    {devis.numero} envoyé le {formatDate(devis.dateEnvoi)}
                    {devis.relances.length > 0 && `, ${devis.relances.length} relance${devis.relances.length > 1 ? "s" : ""} déjà faite${devis.relances.length > 1 ? "s" : ""}`}
                  </p>
                </div>
                <div className="etiquette">
                  {action.type === "relance" ? (
                    <>
                      Relance {action.numero}/3
                      {action.retard > 0 && <span className="retard">{action.retard} j de retard</span>}
                    </>
                  ) : (
                    <>Sans réponse depuis {action.jours} j</>
                  )}
                </div>
              </div>

              {action.type === "cloture" ? (
                <div className="boutons">
                  <button className="btn discret" onClick={() => onStatut(devis.id, "perdu")}>
                    Classer sans suite
                  </button>
                  <button className="btn discret" onClick={() => onStatut(devis.id, "accepte")}>
                    Le client a accepté
                  </button>
                </div>
              ) : b ? (
                <div className="brouillon">
                  <label>
                    Objet
                    <input value={b.objet} onChange={(e) => modifier(devis.id, "objet", e.target.value)} />
                  </label>
                  <label>
                    Message
                    <textarea rows={11} value={b.texte} onChange={(e) => modifier(devis.id, "texte", e.target.value)} />
                  </label>
                  <div className="boutons">
                    <span className="muted petit">{b.source === "claude" ? "Rédigé par Claude" : "Modèle de relance"}</span>
                    <button className="btn discret" onClick={() => navigator.clipboard.writeText(b.texte)}>
                      Copier
                    </button>
                    <a className="btn discret" href={mailto(devis, b)}>
                      Ouvrir dans la messagerie
                    </a>
                    <button className="btn" onClick={() => envoyee(devis)}>
                      Marquer comme envoyée
                    </button>
                  </div>
                </div>
              ) : (
                <div className="boutons">
                  <button className="btn discret" onClick={() => onStatut(devis.id, "accepte")}>
                    Accepté
                  </button>
                  <button className="btn discret" onClick={() => onStatut(devis.id, "refuse")}>
                    Refusé
                  </button>
                  <button className="btn" onClick={() => preparer([{ devis, action }])} disabled={enCours.has(devis.id)}>
                    {enCours.has(devis.id) ? "Rédaction..." : "Préparer la relance"}
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
