import { useCallback, useEffect, useState } from "react";
import { SupabaseClient } from "@supabase/supabase-js";
import { Devis, Reglages, Relance, Statut, aRepondu } from "./lib/types";
import { ERREUR_BASE, LigneDevis, versDevis, versLigne } from "./lib/db";
import { todayIso } from "./lib/dates";
import { Store } from "./App";

// Chaque modification est écrite puis la liste est relue : plus simple qu'une mise à jour locale, et toujours juste.
export function useDevisSupabase(db: SupabaseClient, entrepriseId: string): Store & { erreur: string } {
  const [devis, setDevis] = useState<Devis[]>([]);
  const [erreur, setErreur] = useState("");

  // shortcut: l'API renvoie 1000 lignes au plus, paginer quand une entreprise approche ce nombre de devis.
  const recharger = useCallback(async () => {
    const { data, error } = await db
      .from("devis")
      .select("*, relances(date, objet, texte, envoi_auto)")
      .eq("entreprise_id", entrepriseId)
      .order("date_envoi", { ascending: false });
    setErreur(error ? ERREUR_BASE : "");
    if (data) setDevis((data as LigneDevis[]).map(versDevis));
  }, [db, entrepriseId]);

  useEffect(() => {
    recharger();
  }, [recharger]);

  const ecrire = async (requete: PromiseLike<{ error: { message: string } | null }>) => {
    const { error } = await requete;
    await recharger();
    if (error) setErreur(ERREUR_BASE);
    return !error;
  };

  return {
    devis,
    erreur,
    ajouter: (devis: Devis[]) => ecrire(db.from("devis").insert(devis.map((d) => versLigne(d, entrepriseId)))),
    relancer: (id: string, r: Relance) => ecrire(db.from("relances").insert({ devis_id: id, ...r })),
    annulerRelance: (id: string, date: string) => ecrire(db.from("relances").delete().eq("devis_id", id).eq("date", date)),
    changerStatut: (id: string, statut: Statut, dateReponse = aRepondu(statut) ? todayIso() : undefined) =>
      ecrire(db.from("devis").update({ statut, date_reponse: dateReponse ?? null }).eq("id", id)),
    regler: (id: string, { consentement, nePasRelancer }: Reglages) =>
      ecrire(db.from("devis").update({ consentement, ne_pas_relancer: nePasRelancer }).eq("id", id)),
    supprimer: (id: string) => ecrire(db.from("devis").delete().eq("id", id)),
  };
}
