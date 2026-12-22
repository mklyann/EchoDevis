import { useState } from "react";
import { Devis } from "../lib/types";
import { LigneImport, MODELE_CSV, analyserCsv, decoder } from "../lib/importCsv";
import { aTraiter } from "../lib/relances";
import { formatDate } from "../lib/dates";
import { formatEuros, pluriel } from "../lib/format";
import Dialogue from "./Dialogue";

type Props = { existants: Devis[]; today: string; onImporter: (devis: Devis[]) => void; onFermer: () => void };

export default function ImportDevis({ existants, today, onImporter, onFermer }: Props) {
  const [lignes, setLignes] = useState<LigneImport[]>([]);
  const [erreur, setErreur] = useState("");
  const [nom, setNom] = useState("");

  async function lire(fichier?: File) {
    setLignes([]);
    setErreur("");
    setNom(fichier?.name ?? "");
    if (!fichier) return;
    try {
      setLignes(analyserCsv(decoder(await fichier.arrayBuffer()), existants, today));
    } catch (e) {
      setErreur((e as Error).message);
    }
  }

  const devis = lignes.flatMap((l) => l.devis ?? []);
  const doublons = lignes.filter((l) => l.doublon).length;
  const rejetes = lignes.length - devis.length - doublons;
  const sansAccord = devis.filter((d) => !d.consentement).length;
  const nouveaux = new Set(devis.map((d) => d.id));
  const aRelancer = aTraiter([...existants, ...devis], today).filter((x) => nouveaux.has(x.devis.id)).length;

  return (
    <Dialogue titre="Importer des devis" onFermer={onFermer}>
      <p>
        Fichier CSV avec le nom du client, l'e-mail, les travaux, le montant, la date d'envoi et l'accord de relance (oui ou non).{" "}
        <a href={`data:text/csv;charset=utf-8,${encodeURIComponent("\uFEFF" + MODELE_CSV)}`} download="modele-devis.csv">
          Télécharger le modèle
        </a>
      </p>
      <label className="fichier">
        {/* Le bouton du navigateur suit la langue de l'appareil : on affiche le nôtre. */}
        <input type="file" className="cache" accept=".csv,text/csv" onChange={(e) => lire(e.target.files?.[0])} />
        <span className="btn discret">Choisir un fichier</span> {nom || "Aucun fichier choisi"}
      </label>

      <div aria-live="polite">
        {erreur && <p className="erreur">{erreur}</p>}
        {lignes.length > 0 && (
          <>
            <p>
              <strong>{devis.length} à importer</strong>, {pluriel(rejetes, "rejeté")}, {pluriel(doublons, "doublon")}.
            </p>
            {devis.length > 0 && (
              <p className="muted petit">
                {sansAccord > 0 && `${sansAccord} sans accord, jamais relancé${sansAccord > 1 ? "s" : ""}. `}
                {aRelancer > 0 &&
                  `${aRelancer} à relancer dès aujourd'hui. Si l'envoi automatique est activé, ces relances partiront au prochain envoi du matin.`}
              </p>
            )}
          </>
        )}
      </div>

      {lignes.length > 0 && (
        <ul className="apercu-import">
          {lignes.map((l) => (
            <li key={l.ligne}>
              <span className="muted">Ligne {l.ligne}</span>
              <div>
                <strong>{l.client || "Sans nom"}</strong>
                {l.devis && `, ${formatEuros(l.devis.montant)}, ${formatDate(l.devis.dateEnvoi)}`}
                {l.raisons.length > 0 && (
                  <div className="sans-accord">
                    {!l.devis && (l.doublon ? "Doublon : " : "Rejeté : ")}
                    {l.raisons.join(", ")}
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="boutons">
        <button className="btn discret" onClick={onFermer}>
          Annuler
        </button>
        <button className="btn" disabled={!devis.length} onClick={() => onImporter(devis)}>
          {devis.length ? `Importer ${devis.length} devis` : "Importer"}
        </button>
      </div>
    </Dialogue>
  );
}
