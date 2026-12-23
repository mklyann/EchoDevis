import { useEffect, useState } from "react";
import { Abonnement as Etat } from "../lib/abonnement";
import { formatDate } from "../lib/dates";

// N'affiche rien tant que le paiement n'est pas ouvert sur le serveur.
export default function Abonnement({ jeton }: { jeton: string }) {
  const [etat, setEtat] = useState<Etat>({ ouvert: false });
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState("");

  async function appeler(action?: string) {
    setOccupe(true);
    const res = await fetch("/api/abonnement", {
      method: action ? "POST" : "GET",
      headers: { Authorization: `Bearer ${jeton}`, "Content-Type": "application/json" },
      body: action && JSON.stringify({ action }),
    }).catch(() => null);
    const data = res?.ok ? await res.json().catch(() => null) : null;
    setOccupe(false);
    if (data?.url) return location.assign(data.url);
    if (data) setEtat(data);
    setErreur(data || !action ? "" : "La demande n'a pas abouti, rien n'a changé. Réessayez.");
  }

  useEffect(() => {
    appeler();
  }, []);

  if (!etat.ouvert) return null;
  const { statut, resilie } = etat;
  const date = etat.echeance && formatDate(etat.echeance);

  return (
    <section style={{ marginTop: 40 }}>
      <h2>Abonnement</h2>
      <p>
        {statut === "aucun" && "19 € par mois, sans engagement. Vous pouvez résilier à tout moment, en un clic."}
        {statut === "impaye" && "Le dernier paiement n'est pas passé. Mettez votre carte à jour pour garder votre abonnement."}
        {statut === "actif" && (resilie ? `Abonnement résilié. Il reste actif jusqu'au ${date}, sans nouveau paiement.` : `Abonnement actif. Prochain paiement le ${date}.`)}
      </p>
      <div className="actions" style={{ justifyContent: "flex-start" }}>
        {statut === "aucun" ? (
          <button className="btn" disabled={occupe} onClick={() => appeler("payer")}>
            S'abonner
          </button>
        ) : (
          <>
            <button className="btn discret" disabled={occupe} onClick={() => appeler("factures")}>
              Factures et carte
            </button>
            <button className="btn discret" disabled={occupe} onClick={() => appeler(resilie ? "reprendre" : "resilier")}>
              {resilie ? "Reprendre l'abonnement" : "Résilier"}
            </button>
          </>
        )}
      </div>
      {erreur && <p className="erreur" role="alert">{erreur}</p>}
    </section>
  );
}
