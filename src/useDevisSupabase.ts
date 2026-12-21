import { useCallback, useEffect, useState } from "react";
import { SupabaseClient } from "@supabase/supabase-js";
import { Devis, Reglages, Relance, Statut, aRepondu } from "./lib/types";
import { LigneDevis, versDevis, versLigne } from "./lib/db";
import { todayIso } from "./lib/dates";
import { Store } from "./App";

// Chaque modification est écrite puis la liste est relue : plus simple qu'une mise à jour locale, et toujours juste.
export function useDevisSupabase(db: SupabaseClient, entrepriseId: string): Store & { erreur: string } {
  const [devis, setDevis] = useState<Devis[]>([]);
  const [erreur, setErreur] = useState("");

  const recharger = useCallback(async () => {
    const { data, error } = await db
      .from("devis")
      .select("*, relances(date, objet, texte)")
      .eq("entreprise_id", entrepriseId)
      .order("date_envoi", { ascending: false });
    setErreur(error?.message ?? "");
    if (data) setDevis((data as LigneDevis[]).map(versDevis));
  }, [db, entrepriseId]);

  useEffect(() => {
    recharger();
  }, [recharger]);

  const ecrire = async (requete: PromiseLike<{ error: { message: string } | null }>) => {
    const { error } = await requete;
    await recharger();
    if (error) setErreur(error.message);
  };

  return {
    devis,
    erreur,
    ajouter: (d: Devis) => ecrire(db.from("devis").insert(versLigne(d, entrepriseId))),
    relancer: (id: string, r: Relance) => ecrire(db.from("relances").insert({ devis_id: id, ...r })),
    changerStatut: (id: string, statut: Statut) =>
      ecrire(
        db
          .from("devis")
          .update({ statut, date_reponse: aRepondu(statut) ? todayIso() : null })
          .eq("id", id),
      ),
    regler: (id: string, { consentement, nePasRelancer }: Reglages) =>
      ecrire(db.from("devis").update({ consentement, ne_pas_relancer: nePasRelancer }).eq("id", id)),
    supprimer: (id: string) => ecrire(db.from("devis").delete().eq("id", id)),
  };
}
