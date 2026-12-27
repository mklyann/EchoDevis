import { Dispatch, SetStateAction, useCallback, useRef, useState } from "react";
import { Artisan, BrouillonOuvert, Brouillons, Devis, Relance, Statut } from "../lib/types";
import { Action, Echeance, PLAFOND_JOUR, departAutomatique } from "../lib/relances";
import type { Message } from "../App";
import { addDays, formatDate } from "../lib/dates";
import { formatEuros, nomClient, pluriel, villePropre } from "../lib/format";
import { avecLiens, estDemo, lienDesinscription, mailto, sansLiens } from "../lib/modeles";
import { estModifie, redigerRelance } from "../lib/redaction";
import { correspond } from "../lib/recherche";
import { useConfirmation } from "./Confirmation";
import Menu from "./Menu";
import Recherche, { SansResultat } from "./Recherche";

type Props = {
  file: { devis: Devis; action: Action }[];
  aVenir: Echeance[];
  today: string;
  recherche: string;
  onRecherche: (recherche: string) => void;
  artisan: Artisan;
  brouillons: Brouillons;
  setBrouillons: Dispatch<SetStateAction<Brouillons>>;
  onRelance: (id: string, relance: Relance) => void;
  onStatut: (id: string, statut: Statut) => void;
  onArret: (id: string) => void;
  // E-mails déjà envoyés aujourd'hui par le serveur.
  envois: number;
  onSimulerPlafond?: () => void;
  envoiAuto: boolean;
  onEnvoi: (id: string, message?: Message) => Promise<boolean>;
};

// Un message par relance : celui de la deuxième ne reprend pas celui de la première.
const cle = (d: Devis) => `${d.id}/${d.relances.length + 1}`;
const ouvert = (b?: BrouillonOuvert | null) => b === null || b?.ferme === false;

export default function FileRelances({ file: toutes, aVenir: suite, today, recherche, onRecherche, artisan, brouillons, setBrouillons, onRelance, onStatut, onArret, envois, onSimulerPlafond, envoiAuto, onEnvoi }: Props) {
  const file = toutes.filter((x) => correspond(x.devis, recherche));
  const aVenir = suite.filter((x) => correspond(x.devis, recherche));
  const [envoi, setEnvoi] = useState("");
  const { fenetre, confirmer } = useConfirmation();
  const [copie, setCopie] = useState<{ id: string; ok: boolean } | null>(null);

  // Le message qu'on vient d'ouvrir se montre par le haut : le nom du client, l'objet, puis la salutation.
  const demande = useRef("");
  const montrer = useCallback((e: HTMLElement | null) => {
    if (e?.dataset.cle !== demande.current) return;
    demande.current = "";
    e.focus({ preventScroll: true });
    e.closest("li")!.scrollIntoView();
  }, []);

  const modifier = (k: string, valeurs: Partial<BrouillonOuvert>) => setBrouillons((all) => ({ ...all, [k]: { ...all[k]!, ...valeurs } }));

  function preparer(items: typeof file) {
    for (const { devis, action } of items) {
      const k = cle(devis);
      if (action.type !== "relance" || brouillons[k] === null) continue;
      if (brouillons[k]) {
        modifier(k, { ferme: false });
        continue;
      }
      setBrouillons((all) => ({ ...all, [k]: null }));
      redigerRelance(devis, action.numero, artisan).then(({ objet, texte, source }) => {
        const modele = { objet, texte: sansLiens(texte, devis.id) };
        setBrouillons((all) => ({ ...all, [k]: { ...modele, source, modele, ferme: false } }));
      });
    }
  }

  async function copier(id: string, texte: string) {
    const ok = await navigator.clipboard.writeText(texte).then(() => true, () => false);
    setCopie({ id, ok });
    setTimeout(() => setCopie((c) => (c?.id === id ? null : c)), 2000);
  }

  const oublier = (k: string) => setBrouillons(({ [k]: _, ...reste }) => reste);

  function envoyee(devis: Devis, message: Message) {
    onRelance(devis.id, { date: today, ...message });
    oublier(cle(devis));
  }

  async function envoyer(devis: Devis, message?: Message) {
    setEnvoi(devis.id);
    if (await onEnvoi(devis.id, message)) oublier(cle(devis));
    setEnvoi("");
  }

  const complet = envois >= PLAFOND_JOUR;
  // Seule la démo peut simuler le plafond. Un seul bouton doré par niveau, sans rien changer dans l'espace connecté.
  const demo = !!onSimulerPlafond;

  const relances = file.filter((x) => x.action.type === "relance");

  return (
    <section>
      {(toutes.length > 0 || suite.length > 0) && (
        <div className="barre filtres">
          <Recherche valeur={recherche} onChange={onRecherche} />
        </div>
      )}
      {file.length === 0 && toutes.length > 0 && (
        <SansResultat quoi="Aucune relance du jour" recherche={recherche} onRecherche={onRecherche}>
          Ce devis n'a peut-être rien à envoyer aujourd'hui : regardez aussi l'onglet Devis.
        </SansResultat>
      )}
      {toutes.length === 0 && <p className="vide">Aucun devis à relancer aujourd'hui. Quand vous ajoutez un devis, sa première relance arrive le lendemain de son envoi.</p>}
      {file.length > 0 && (
        <div className="barre">
          <p>
            {`${pluriel(relances.length, "relance")} à envoyer, ${file.length - relances.length} devis à classer. `}
            <span className="muted petit envois">
              {`Envois par ÉchoDevis aujourd'hui : ${envois} sur ${PLAFOND_JOUR}`}
              {complet
                ? `. Plafond atteint : les relances restantes sont reportées à demain${envoiAuto ? "" : ", à valider"}. Vous pouvez aussi les envoyer depuis votre messagerie.`
                : `, il en reste ${PLAFOND_JOUR - envois}.`}{" "}
              {onSimulerPlafond && (
                <button className="lien" onClick={onSimulerPlafond}>
                  {complet ? "Revenir au vrai compte" : "Simuler le plafond atteint"}
                </button>
              )}
            </span>
          </p>
          <button className={demo ? "btn discret" : "btn"} onClick={() => preparer(file)} disabled={relances.every((x) => ouvert(brouillons[cle(x.devis)]))}>
            Préparer toutes les relances
          </button>
        </div>
      )}

      <ul className="file">
        {file.map(({ devis, action }) => {
          const k = cle(devis);
          const garde = brouillons[k];
          const b = ouvert(garde) ? garde : undefined;
          // Le brouillon affiché n'a pas de lien : ils s'ajoutent à ce qui est vraiment envoyé ou copié.
          const message = b && { objet: b.objet, texte: avecLiens(b.texte, devis) };
          return (
            <li key={devis.id} className="carte">
              <div className="carte-tete">
                <div>
                  <strong>{nomClient(devis)}</strong>
                  <p>
                    {`${devis.travaux}, ${formatEuros(devis.montant)}`}
                  </p>
                  <p className="muted petit">
                    {[
                      villePropre(devis.client.ville),
                      `devis ${devis.numero} envoyé le ${formatDate(devis.dateEnvoi)}`,
                      devis.relances.length > 0 && `${pluriel(devis.relances.length, "relance")} déjà faite${devis.relances.length > 1 ? "s" : ""}`,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                </div>
                <div className="etiquette">
                  {action.type === "relance" ? (
                    <>
                      {`Relance ${action.numero}/3 `}
                      {complet && <span className="retard">Reportée à demain</span>}
                      {action.retard > 0 && <span className="retard">{`Prévue le ${formatDate(addDays(today, -action.retard))}, ${action.retard}\u00a0j de retard`}</span>}
                    </>
                  ) : (
                    `Sans réponse depuis ${action.jours}\u00a0j`
                  )}
                </div>
              </div>

              {b && message && (
                <div className="brouillon" ref={montrer} data-cle={k} tabIndex={-1} role="group" aria-label={`Message pour ${nomClient(devis)}`}>
                  <p>
                    À {devis.client.email}.{" "}
                    <strong>{envoiAuto ? `Envoi automatique prévu ${departAutomatique(new Date())}, avec un texte rédigé à ce moment-là.` : "Envoyée uniquement après votre validation."}</strong>
                    {envoiAuto && " Pour envoyer votre version, validez-la avant."}
                  </p>
                  <label>
                    Objet
                    <textarea rows={2} value={b.objet} onChange={(e) => modifier(k, { objet: e.target.value.replace(/\s*\n\s*/g, " ") })} />
                  </label>
                  <label>
                    Message
                    <textarea rows={15} value={b.texte} onChange={(e) => modifier(k, { texte: e.target.value })} />
                  </label>
                  <p className="petit" role="status">
                    {estModifie(b) && (
                      <>
                        {estDemo(devis.id) && "Changements gardés dans ce navigateur. "}
                        <button className="lien" onClick={() => modifier(k, b.modele)}>
                          Revenir au texte proposé
                        </button>
                      </>
                    )}
                  </p>
                  <p className="petit">
                    Lien de désinscription ajouté à la fin du message, à l'envoi. Il fonctionne dans l'e-mail que reçoit le client, pas dans cet aperçu.
                  </p>
                  <p className="muted petit">
                    {b.source === "claude" ? "Rédigé par Claude. " : "Modèle de relance. "}
                    {estDemo(devis.id) && (
                      <a href={lienDesinscription(devis.id)} target="_blank" rel="noreferrer">
                        Essayer le lien de désinscription, comme le client
                      </a>
                    )}
                  </p>
                  {(devis.signable || devis.sansSignature) && (
                    <p className="muted petit">
                      {devis.signable ? "L'e-mail envoyé contient le bouton « Lire et signer le devis »." : `Pas de bouton de signature dans cet e-mail : ${devis.sansSignature}.`}
                    </p>
                  )}
                  <p className="petit autrement">
                    Pour l'envoyer vous-même :{" "}
                    <button className="lien" onClick={() => copier(devis.id, message.texte)} aria-live="polite">
                      {copie?.id !== devis.id ? "Copier le message" : copie.ok ? "Copié" : "Copie impossible"}
                    </button>{" "}
                    <a href={mailto(devis, message)}>Ouvrir dans la messagerie</a>
                  </p>
                </div>
              )}

              <div className="boutons">
                {demo && message && <p className="sans-envoi">Simulation : aucun e-mail réel n'est envoyé.</p>}
                <Menu titre="Autres actions">
                  <button onClick={() => onStatut(devis.id, "accepte")}>Devis accepté</button>
                  <button onClick={() => onStatut(devis.id, "refuse")}>Devis refusé</button>
                </Menu>
                {action.type === "relance" && (
                  <button className="btn discret" onClick={() => onArret(devis.id)}>
                    Ne pas relancer
                  </button>
                )}
                <button className="btn discret" onClick={() => onStatut(devis.id, "repondu")}>
                  Le client a répondu
                </button>
                {action.type === "cloture" ? (
                  <button className={demo ? "btn discret" : "btn"} onClick={() => onStatut(devis.id, "perdu")}>
                    Classer sans suite
                  </button>
                ) : message ? (
                  <>
                    <button
                      className="btn discret"
                      onClick={(e) => {
                        e.currentTarget.closest("li")!.scrollIntoView();
                        modifier(k, { ferme: true });
                      }}
                    >
                      Fermer
                    </button>
                    <button className="btn discret" disabled={!!envoi} onClick={() => envoyee(devis, message)}>
                      Marquer comme envoyée
                    </button>
                    <button className="btn" disabled={!!envoi || complet} onClick={() => envoyer(devis, message)}>
                      {envoi === devis.id ? "Envoi..." : "Valider et envoyer"}
                    </button>
                  </>
                ) : (
                  <>
                    {envoiAuto && (
                      <button
                        className="btn discret"
                        disabled={!!envoi || complet}
                        onClick={() =>
                          confirmer({
                            titre: "Envoyer la relance maintenant ?",
                            texte: `La relance ${action.numero} sur 3 du devis ${devis.numero} sera envoyée immédiatement à ${nomClient(devis)}, ${devis.client.email}, avec le texte de l'envoi automatique. Un e-mail envoyé ne peut pas être annulé.`,
                            action: "Envoyer maintenant",
                            onConfirmer: () => envoyer(devis),
                          })
                        }
                      >
                        {envoi === devis.id ? "Envoi..." : "Envoyer maintenant"}
                      </button>
                    )}
                    <button
                      className="btn"
                      onClick={() => {
                        demande.current = k;
                        preparer([{ devis, action }]);
                      }}
                      disabled={b === null}
                    >
                      {b === null ? "Rédaction..." : garde ? "Reprendre la relance" : "Préparer la relance"}
                    </button>
                  </>
                )}
              </div>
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
                <strong>{formatDate(e.prevue)}</strong>{` : relance ${e.numero}/3, ${nomClient(e.devis)}, devis ${e.devis.numero}`}
                {e.decalee && <span className="muted"> (décalée : une seule relance par jour et par client)</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
      {fenetre}
    </section>
  );
}
