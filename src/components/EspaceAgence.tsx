import { ReactNode, useEffect, useState } from "react";
import { SupabaseClient } from "@supabase/supabase-js";
import { ERREUR_BASE, Entreprise, LigneDevis, versDevis } from "../lib/db";
import { todayIso } from "../lib/dates";
import { PLAFOND_JOUR, aTraiter, envoisDuJour } from "../lib/relances";
import { aRepondu } from "../lib/types";
import { CONTACT } from "../lib/contact";
import { estEssai } from "../lib/signature";
import Logo from "./Logo";
import LogoClient from "./LogoClient";
import PiedDePage from "./PiedDePage";

export type Agence = { nom: string; max_entreprises?: number };
type Props = { db: SupabaseClient; agence: Agence; entreprises: Entreprise[]; onOuvrir: (id: string) => void; onCreer: () => void; children: ReactNode };

function bilan(lignes: LigneDevis[]) {
  const avecEssais = lignes.map(versDevis);
  const tous = avecEssais.filter((d) => !estEssai(d));
  const presents = tous.filter((d) => !d.supprimeLe);
  return {
    devis: presents.length,
    aRelancer: aTraiter(tous, todayIso()).filter((x) => x.action.type === "relance").length,
    // Tout ce qui est parti, comme dans le journal : essais et devis supprimés compris.
    aujourdhui: envoisDuJour(avecEssais, todayIso()),
    envoyees: avecEssais.reduce((n, d) => n + d.relances.length, 0),
    reponses: presents.filter((d) => aRepondu(d.statut)).length,
  };
}

// Les entreprises clientes d'une agence, et où en sont leurs relances.
export default function EspaceAgence({ db, agence, entreprises, onOuvrir, onCreer, children }: Props) {
  const [bilans, setBilans] = useState<Record<string, ReturnType<typeof bilan>>>();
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
    <div className="app espace">
      <header className="entete">
        <div>
          <Logo lien={false} />
          <h1>{agence.nom}</h1>
          <p className="muted">Vos entreprises clientes, chacune avec son nom, son logo et sa couleur.</p>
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
      {erreur && <p className="erreur" role="alert">{erreur}</p>}
      {entreprises.length === 0 ? (
        <p className="vide">Aucune entreprise pour l'instant. Créez la première avec son nom, son logo et sa couleur.</p>
      ) : (
        <table className="empilable fiches entreprises">
          <thead>
            <tr>
              <th>Entreprise</th>
              <th>Envoi des relances</th>
              <th>À relancer aujourd'hui</th>
              <th>Envois du jour</th>
              <th>Relances envoyées en tout</th>
              <th>Réponses, hors essais</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {entreprises.map((e) => {
              const b = bilans?.[e.id];
              const compte = (valeur: (b: ReturnType<typeof bilan>) => ReactNode) =>
                b ? valeur(b) : bilans || erreur ? <span className="muted">Indisponible</span> : <span className="attente" role="img" aria-label="Chargement" />;
              return (
                <tr key={e.id}>
                  <td className="titre">
                    <LogoClient url={e.logo_url} sinon={<span className="pastille" style={{ background: e.couleur }} />} />
                    <strong>{e.nom}</strong>
                  </td>
                  <td data-label="Envoi des relances">
                    <span className={e.envoi_auto ? "etat auto" : "etat"}>{e.envoi_auto ? "Automatique" : "Après validation"}</span>
                  </td>
                  <td data-label="À relancer aujourd'hui">{compte((b) => b.aRelancer)}</td>
                  <td data-label="Envois du jour">{compte((b) => `${b.aujourdhui} sur ${PLAFOND_JOUR}`)}</td>
                  <td data-label="Relances envoyées en tout">{compte((b) => b.envoyees)}</td>
                  <td data-label="Réponses, hors essais">{compte((b) => `${b.reponses} sur ${b.devis} devis`)}</td>
                  <td>
                    <button className="btn" aria-label={`Ouvrir ${e.nom}`} onClick={() => onOuvrir(e.id)}>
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
