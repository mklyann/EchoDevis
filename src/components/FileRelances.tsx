import { useState } from "react";
import { Artisan, Brouillon, Devis, Relance, Statut } from "../lib/types";
import { Action, Echeance } from "../lib/relances";
import { formatDate } from "../lib/dates";
import { formatEuros, pluriel } from "../lib/format";
import { estDemo, lienDesinscription, mailto } from "../lib/modeles";
import { redigerRelance } from "../lib/redaction";

type Props = {
  file: { devis: Devis; action: Action }[];
  aVenir: Echeance[];
  today: string;
  artisan: Artisan;
  onRelance: (id: string, relance: Relance) => void;
  onStatut: (id: string, statut: Statut) => void;
  onArret: (id: string) => void;
};

export default function FileRelances({ file, aVenir, today, artisan, onRelance, onStatut, onArret }: Props) {
  // null : rédaction en cours
  const [brouillons, setBrouillons] = useState<Record<string, Brouillon | null>>({});

  const [copie, setCopie] = useState<{ id: string; ok: boolean } | null>(null);

  function preparer(items: typeof file) {
    for (const { devis, action } of items) {
      if (action.type !== "relance" || devis.id in brouillons) continue;
      setBrouillons((all) => ({ ...all, [devis.id]: null }));
      redigerRelance(devis, action.numero, artisan).then((b) => setBrouillons((all) => ({ ...all, [devis.id]: b })));
    }
  }

  function modifier(id: string, champ: "objet" | "texte", valeur: string) {
    setBrouillons((all) => ({ ...all, [id]: { ...all[id]!, [champ]: valeur } }));
  }

  async function copier(id: string, texte: string) {
    const ok = await navigator.clipboard.writeText(texte).then(() => true, () => false);
    setCopie({ id, ok });
    setTimeout(() => setCopie((c) => (c?.id === id ? null : c)), 2000);
  }

  function envoyee(devis: Devis, b: Brouillon) {
    onRelance(devis.id, { date: today, objet: b.objet, texte: b.texte });
    setBrouillons(({ [devis.id]: _, ...reste }) => reste);
  }

  const relances = file.filter((x) => x.action.type === "relance");

  return (
    <section>
      {file.length === 0 && <p className="vide">Aucun devis à relancer aujourd'hui.</p>}
      {file.length > 0 && (
        <div className="barre">
          <p>
            {pluriel(relances.length, "relance")} à envoyer, {file.length - relances.length} devis à classer.
          </p>
          <button className="btn" onClick={() => preparer(file)} disabled={relances.every((x) => x.devis.id in brouillons)}>
            Préparer toutes les relances
          </button>
        </div>
      )}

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
                    {devis.relances.length > 0 && `, ${pluriel(devis.relances.length, "relance")} déjà faite${devis.relances.length > 1 ? "s" : ""}`}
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
                  <button className="btn discret" onClick={() => onStatut(devis.id, "repondu")}>
                    Le client a répondu
                  </button>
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
                    <textarea rows={15} value={b.texte} onChange={(e) => modifier(devis.id, "texte", e.target.value)} />
                  </label>
                  {estDemo(devis.id) && (
                    <p className="petit">
                      <a href={lienDesinscription(devis.id)} target="_blank" rel="noreferrer">
                        Essayer le lien de désinscription, comme le client
                      </a>
                    </p>
                  )}
                  <div className="boutons">
                    <button className="btn discret" onClick={() => onArret(devis.id)}>
                      Ne pas relancer
                    </button>
                    <button className="btn discret" onClick={() => onStatut(devis.id, "repondu")}>
                      Le client a répondu
                    </button>
                    <span className="muted petit">{b.source === "claude" ? "Rédigé par Claude" : "Modèle de relance"}</span>
                    <button className="btn discret" onClick={() => copier(devis.id, b.texte)} aria-live="polite">
                      {copie?.id !== devis.id ? "Copier" : copie.ok ? "Copié" : "Copie impossible"}
                    </button>
                    <a className="btn discret" href={mailto(devis, b)}>
                      Ouvrir dans la messagerie
                    </a>
                    <button className="btn" onClick={() => envoyee(devis, b)}>
                      Marquer comme envoyée
                    </button>
                  </div>
                </div>
              ) : (
                <div className="boutons">
                  <button className="btn discret" onClick={() => onArret(devis.id)}>
                    Ne pas relancer
                  </button>
                  <button className="btn discret" onClick={() => onStatut(devis.id, "repondu")}>
                    Le client a répondu
                  </button>
                  <button className="btn discret" onClick={() => onStatut(devis.id, "accepte")}>
                    Accepté
                  </button>
                  <button className="btn discret" onClick={() => onStatut(devis.id, "refuse")}>
                    Refusé
                  </button>
                  <button className="btn" onClick={() => preparer([{ devis, action }])} disabled={b === null}>
                    {b === null ? "Rédaction..." : "Préparer la relance"}
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {aVenir.length > 0 && (
        <div className="a-venir">
          <h2>Prochaines relances</h2>
          <ul>
            {aVenir.map((e) => (
              <li key={e.devis.id}>
                <strong>{formatDate(e.prevue)}</strong> : relance {e.numero}/3, {e.devis.client.prenom} {e.devis.client.nom}, devis {e.devis.numero}
                {e.decalee && <span className="muted"> (décalée : une seule relance par jour et par client)</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
