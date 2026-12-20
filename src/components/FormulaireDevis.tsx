import { FormEvent, useState } from "react";
import { Devis } from "../lib/types";
import { todayIso } from "../lib/dates";

type Props = { numero: string; onValider: (d: Devis) => void; onAnnuler: () => void };

export default function FormulaireDevis({ numero, onValider, onAnnuler }: Props) {
  const [f, setF] = useState({
    numero,
    prenom: "",
    nom: "",
    email: "",
    ville: "",
    professionnel: false,
    travaux: "",
    montant: "",
    dateEnvoi: todayIso(),
  });

  const champ = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  function valider(e: FormEvent) {
    e.preventDefault();
    onValider({
      id: crypto.randomUUID(),
      numero: f.numero,
      client: { prenom: f.prenom.trim(), nom: f.nom.trim(), email: f.email.trim(), ville: f.ville.trim(), professionnel: f.professionnel },
      travaux: f.travaux.trim(),
      montant: Number(f.montant),
      dateEnvoi: f.dateEnvoi,
      statut: "en_attente",
      relances: [],
    });
  }

  return (
    <div className="fond" onClick={onAnnuler}>
      <form className="modale" onSubmit={valider} onClick={(e) => e.stopPropagation()}>
        <h2>Nouveau devis</h2>
        <div className="grille">
          <label>
            Prénom
            <input required value={f.prenom} onChange={champ("prenom")} />
          </label>
          <label>
            Nom
            <input required value={f.nom} onChange={champ("nom")} />
          </label>
          <label>
            Email
            <input required type="email" value={f.email} onChange={champ("email")} />
          </label>
          <label>
            Ville
            <input value={f.ville} onChange={champ("ville")} />
          </label>
          <label className="large">
            Travaux
            <input required value={f.travaux} onChange={champ("travaux")} />
          </label>
          <label>
            Montant TTC
            <input required type="number" min="1" step="any" value={f.montant} onChange={champ("montant")} />
          </label>
          <label>
            Envoyé le
            <input required type="date" max={todayIso()} value={f.dateEnvoi} onChange={champ("dateEnvoi")} />
          </label>
          <label>
            Numéro
            <input required value={f.numero} onChange={champ("numero")} />
          </label>
          <label className="case">
            <input type="checkbox" checked={f.professionnel} onChange={(e) => setF({ ...f, professionnel: e.target.checked })} />
            Client professionnel
          </label>
        </div>
        <div className="boutons">
          <button type="button" className="btn discret" onClick={onAnnuler}>
            Annuler
          </button>
          <button className="btn">Enregistrer</button>
        </div>
      </form>
    </div>
  );
}
