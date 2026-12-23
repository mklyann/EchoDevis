import { FormEvent, useState } from "react";
import { Devis } from "../lib/types";
import { todayIso } from "../lib/dates";
import { ChampsPdf } from "../lib/lirePdf";
import { cleDevis } from "../lib/importCsv";
import { emailValide } from "../lib/connexion";
import { travauxPropre } from "../lib/format";
import Dialogue from "./Dialogue";

type Props = { numero: string; existants: Devis[]; lus?: { champs: ChampsPdf; nom: string }; onValider: (d: Devis) => void; onAnnuler: () => void };

const CHAMPS: [keyof ChampsPdf, string, string?][] = [
  ["prenom", "Prénom (facultatif)"],
  ["nom", "Nom"],
  ["email", "E-mail", "email"],
  ["ville", "Ville (facultatif)"],
  ["travaux", "Travaux"],
  ["montant", "Montant TTC", "number"],
  ["dateEnvoi", "Envoyé le", "date"],
  ["numero", "Numéro du devis"],
];
const FACULTATIFS = ["prenom", "ville"];

// Saisie d'un devis, vide ou remplie d'après un PDF. Dans les deux cas, rien n'est créé sans validation.
export default function FormulaireDevis({ numero, existants, lus, onValider, onAnnuler }: Props) {
  const [erreur, setErreur] = useState("");
  const defaut: ChampsPdf = lus ? { numero, ...lus.champs } : { numero, dateEnvoi: todayIso() };
  const manquants = lus ? CHAMPS.filter(([nom]) => !FACULTATIFS.includes(nom) && !defaut[nom]) : [];

  function valider(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries([...new FormData(e.currentTarget)].map(([k, v]) => [k, String(v).trim()]));
    if (!emailValide(f.email)) return setErreur("Cette adresse e-mail n'est pas valable.");
    const devis: Devis = {
      id: crypto.randomUUID(),
      numero: f.numero,
      client: { prenom: f.prenom, nom: f.nom, email: f.email, ville: f.ville },
      travaux: travauxPropre(f.travaux),
      montant: Number(f.montant),
      dateEnvoi: f.dateEnvoi,
      statut: "en_attente",
      relances: [],
      consentement: f.consentement === "on",
    };
    if (existants.some((d) => !d.supprimeLe && cleDevis(d) === cleDevis(devis))) return setErreur("Doublon : un devis existe déjà pour ce client, avec le même montant et la même date.");
    onValider(devis);
  }

  return (
    <Dialogue titre={lus ? "Vérifier le devis" : "Nouveau devis"} onFermer={onAnnuler}>
      <form onSubmit={valider}>
        {lus && (
          <p>
            Lu dans <strong>{lus.nom}</strong>. Comparez avec votre devis avant d'enregistrer, surtout l'e-mail et le montant.
            {manquants.length > 0 && <span className="sans-accord"> À compléter : {manquants.map(([, label]) => label.toLowerCase()).join(", ")}.</span>}
          </p>
        )}
        <div className="grille">
          {CHAMPS.map(([nom, label, type = "text"]) => (
            <label key={nom} className={nom === "travaux" ? "large" : undefined}>
              {label}
              <input
                name={nom}
                type={type}
                required={!FACULTATIFS.includes(nom)}
                maxLength={type === "text" ? 200 : undefined}
                min={type === "number" ? 0.01 : undefined}
                step={type === "number" ? "any" : undefined}
                max={type === "date" ? todayIso() : undefined}
                defaultValue={defaut[nom]}
              />
            </label>
          ))}
        </div>
        <label className="case" style={{ marginTop: 14 }}>
          <input name="consentement" type="checkbox" />
          Le client accepte d'être recontacté par e-mail au sujet de ce devis
        </label>
        <p className="muted petit">Sans cet accord, le devis est suivi mais ÉchoDevis ne le relancera jamais.</p>
        <div className="boutons">
          {/* L'erreur agrandit le pied : le formulaire remonte d'autant, pour ne rien cacher. */}
          <div role="alert">
            {erreur && (
              <p className="erreur" ref={(e) => e?.closest("dialog")?.scrollBy(0, e.offsetHeight)}>
                {erreur}
              </p>
            )}
          </div>
          <button type="button" className="btn discret" onClick={onAnnuler}>
            Annuler
          </button>
          <button className="btn">Enregistrer</button>
        </div>
      </form>
    </Dialogue>
  );
}
