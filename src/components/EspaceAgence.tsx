import { ReactNode, useEffect, useState } from "react";
import { SupabaseClient } from "@supabase/supabase-js";
import { ERREUR_BASE, Entreprise, LigneDevis, versDevis } from "../lib/db";
import { todayIso } from "../lib/dates";
import { aTraiter } from "../lib/relances";
import { aRepondu } from "../lib/types";
import { CONTACT } from "../lib/contact";
import { estEssai } from "../lib/signature";
import Logo from "./Logo";
import PiedDePage from "./PiedDePage";

export type Agence = { nom: string; max_entreprises?: number };
type Props = { db: SupabaseClient; agence: Agence; entreprises: Entreprise[]; onOuvrir: (id: string) => void; onCreer: () => void; children: ReactNode };

function bilan(lignes: LigneDevis[]) {
  const tous = lignes.map(versDevis).filter((d) => !estEssai(d));
  const presents = tous.filter((d) => !d.supprimeLe);
  return {
    devis: presents.length,
    aRelancer: aTraiter(tous, todayIso()).filter((x) => x.action.type === "relance").length,
    // Le journal garde les relances des devis supprimés : elles ont bien été envoyées.
    envoyees: tous.reduce((n, d) => n + d.relances.length, 0),
    reponses: presents.filter((d) => aRepondu(d.statut)).length,
  };
}

// Les entreprises clientes d'une agence, et où en sont leurs relances.
export default function EspaceAgence({ db, agence, entreprises, onOuvrir, onCreer, children }: Props) {
  const [bilans, setBilans] = useState<Record<string, ReturnType<typeof bilan>>>({});
  const [erreur, setErreur] = useState("");
  const complet = entreprises.length >= (agence.max_entreprises ?? Infinity);

  useEffect(() => {
    // shortcut: tous les devis sont relus à chaque ouverture, compter en base quand une agence dépasse quelques milliers de devis.
    db.from("entreprises")
      .select("id, devis(*, relances(*))")
      .then(({ data, error }) => {
        setErreur(error ? ERREUR_BASE : "");
        if (data) setBilans(Object.fromEntries((data as unknown as { id: string; devis: LigneDevis[] }[]).map((e) => [e.id, bilan(e.devis)])));
      });
  }, [db]);

  return (
    <div className="app">
      <header className="entete">
        <div>
          <Logo lien={false} />
          <h1>{agence.nom}</h1>
          <p className="muted">Vos entreprises clientes, chacune sous sa propre marque.</p>
        </div>
        <div className="actions">
          <button className="btn" disabled={complet} onClick={onCreer}>
            Nouvelle entreprise
          </button>
          <button className="btn discret" onClick={() => db.auth.signOut()}>
            Se déconnecter
          </button>
        </div>
      </header>
      {complet && (
        <p className="muted">
          Vous avez atteint {agence.max_entreprises} entreprises, la limite de la phase de test. Pour en ajouter, écrivez à{" "}
          <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.
        </p>
      )}
      {erreur && <p className="erreur">{erreur}</p>}
      {entreprises.length === 0 ? (
        <p className="vide">Aucune entreprise pour l'instant. Créez la première avec son nom, son logo et sa couleur.</p>
      ) : (
        <table className="empilable fiches">
          <thead>
            <tr>
              <th>Entreprise</th>
              <th>Départ des relances</th>
              <th>À relancer aujourd'hui</th>
              <th>Relances envoyées</th>
              <th>Réponses</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {entreprises.map((e) => {
              const b = bilans[e.id];
              return (
                <tr key={e.id}>
                  <td className="titre">
                    {e.logo_url ? <img src={e.logo_url} alt="" /> : <span className="pastille" style={{ background: e.couleur }} />}
                    <strong>{e.nom}</strong>
                  </td>
                  <td data-label="Départ des relances">{e.envoi_auto ? "Automatique" : "Après validation"}</td>
                  <td data-label="À relancer aujourd'hui">{b?.aRelancer ?? "..."}</td>
                  <td data-label="Relances envoyées">{b?.envoyees ?? "..."}</td>
                  <td data-label="Réponses">{b ? `${b.reponses} sur ${b.devis} devis` : "..."}</td>
                  <td>
                    <button className="btn discret" aria-label={`Ouvrir ${e.nom}`} onClick={() => onOuvrir(e.id)}>
                      Ouvrir
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      {children}
      <PiedDePage />
    </div>
  );
}
