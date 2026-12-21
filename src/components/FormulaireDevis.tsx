import { FormEvent, useEffect, useRef } from "react";
import { Devis } from "../lib/types";
import { todayIso } from "../lib/dates";

type Props = { numero: string; onValider: (d: Devis) => void; onAnnuler: () => void };

const CHAMPS: [string, string, string?][] = [
  ["prenom", "Prénom"],
  ["nom", "Nom"],
  ["email", "E-mail", "email"],
  ["ville", "Ville"],
  ["travaux", "Travaux"],
  ["montant", "Montant TTC", "number"],
  ["dateEnvoi", "Envoyé le", "date"],
];

export default function FormulaireDevis({ numero, onValider, onAnnuler }: Props) {
  const dialogue = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!dialogue.current!.open) dialogue.current!.showModal();
  }, []);

  function valider(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries([...new FormData(e.currentTarget)].map(([k, v]) => [k, String(v).trim()]));
    onValider({
      id: crypto.randomUUID(),
      numero,
      client: { prenom: f.prenom, nom: f.nom, email: f.email, ville: f.ville },
      travaux: f.travaux,
      montant: Number(f.montant),
      dateEnvoi: f.dateEnvoi,
      statut: "en_attente",
      relances: [],
      consentement: f.consentement === "on",
    });
  }

  return (
    <dialog ref={dialogue} className="modale" onClose={onAnnuler} aria-labelledby="titre-devis">
      <form onSubmit={valider}>
        <h2 id="titre-devis">Nouveau devis</h2>
        <div className="grille">
          {CHAMPS.map(([nom, label, type = "text"]) => (
            <label key={nom} className={nom === "travaux" ? "large" : undefined}>
              {label}
              <input
                name={nom}
                type={type}
                required={nom !== "ville"}
                min={type === "number" ? 1 : undefined}
                step={type === "number" ? "any" : undefined}
                max={type === "date" ? todayIso() : undefined}
                defaultValue={type === "date" ? todayIso() : undefined}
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
          <button type="button" className="btn discret" onClick={onAnnuler}>
            Annuler
          </button>
          <button className="btn">Enregistrer</button>
        </div>
      </form>
    </dialog>
  );
}
