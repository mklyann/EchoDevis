import { useCallback, useEffect, useState } from "react";
import { SupabaseClient } from "@supabase/supabase-js";
import { Devis, Reglages, Relance, Statut, aRepondu } from "./lib/types";
import { ERREUR_BASE, Entreprise, LigneDevis, versDevis, versLigne } from "./lib/db";
import { todayIso } from "./lib/dates";
import { aUnHistorique } from "./lib/journal";
import { Store } from "./App";

// Demande au serveur d'envoyer la relance due de ce devis, ou un e-mail de test sans devis.
export async function demanderEnvoi(db: SupabaseClient, devis?: string): Promise<{ ok: boolean; texte: string }> {
  const { data } = await db.auth.getSession();
  const res = await fetch("/api/envoi", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token}` },
    body: JSON.stringify({ devis }),
  }).catch(() => null);
  const corps = await res?.json().catch(() => null);
  return { ok: !!res?.ok, texte: corps?.texte ?? "Le serveur ne répond pas. Vérifiez dans le journal si l'e-mail est parti avant de réessayer." };
}

// Chaque modification est écrite puis la liste est relue : plus simple qu'une mise à jour locale, et toujours juste.
export function useDevisSupabase(db: SupabaseClient, { id: entrepriseId, envoi_auto }: Entreprise): Store & { erreur: string } {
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
    supprimer: (id: string) =>
      ecrire(
        aUnHistorique(devis.find((d) => d.id === id)!)
          ? db.from("devis").update({ supprime_le: todayIso() }).eq("id", id)
          : db.from("devis").delete().eq("id", id),
      ),
    envoyer: envoi_auto
      ? async (id: string) => {
          const { ok, texte } = await demanderEnvoi(db, id);
          await recharger();
          if (!ok) setErreur(texte);
          return ok;
        }
      : undefined,
  };
}
