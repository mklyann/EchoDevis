import { useCallback, useEffect, useState } from "react";
import { SupabaseClient } from "@supabase/supabase-js";
import { Devis, Reglages, Relance, Statut, aRepondu } from "./lib/types";
import { ERREUR_BASE, Entreprise, LigneDevis, versDevis, versLigne } from "./lib/db";
import { todayIso } from "./lib/dates";
import { aUnHistorique } from "./lib/journal";
import { avecSignatures } from "./lib/signature";
import { Envoi, Message, Store } from "./App";

// Demande au serveur d'envoyer la relance due de ce devis, ou un e-mail de test sans devis.
export async function demanderEnvoi(db: SupabaseClient, entreprise: string, devis?: string, message?: Message): Promise<Envoi> {
  const { data } = await db.auth.getSession();
  const res = await fetch("/api/envoi", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token}` },
    body: JSON.stringify({ entreprise, devis, ...message }),
  }).catch(() => null);
  const corps = await res?.json().catch(() => null);
  return { ok: !!res?.ok, texte: corps?.texte ?? "Le serveur ne répond pas. Vérifiez dans le journal si l'e-mail est parti avant de réessayer." };
}

const enBase64 = (fichier: File) =>
  new Promise<string>((ok, echec) => {
    const lecteur = new FileReader();
    lecteur.onload = () => ok(String(lecteur.result).split(",")[1]);
    lecteur.onerror = echec;
    lecteur.readAsDataURL(fichier);
  });

// Chaque modification est écrite puis la liste est relue : plus simple qu'une mise à jour locale, et toujours juste.
export function useDevisSupabase(db: SupabaseClient, { id: entrepriseId, envoi_auto, email_reponse }: Entreprise): Store & { erreur: string } {
  const [devis, setDevis] = useState<Devis[]>([]);
  const [erreur, setErreur] = useState("");

  // shortcut: l'API renvoie 1000 lignes au plus, paginer quand une entreprise approche ce nombre de devis.
  const recharger = useCallback(async () => {
    const [{ data, error }, documents, signatures] = await Promise.all([
      db.from("devis").select("*, relances(*)").eq("entreprise_id", entrepriseId).order("date_envoi", { ascending: false }),
      db.from("documents").select("devis_id, nom, devis!inner()").eq("devis.entreprise_id", entrepriseId),
      db.from("signatures").select("devis_id, signataire, signe_le, ip, empreinte, devis!inner()").eq("devis.entreprise_id", entrepriseId),
    ]);
    setErreur(error ? ERREUR_BASE : "");
    if (data) setDevis(avecSignatures((data as LigneDevis[]).map(versDevis), documents.data, signatures.data, email_reponse));
  }, [db, entrepriseId, email_reponse]);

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
    joindre: async (id: string, fichier: File) => {
      const { error } = await db.from("documents").upsert({ devis_id: id, nom: fichier.name.slice(0, 200), contenu: await enBase64(fichier) });
      await recharger();
      return !error;
    },
    lirePdf: async (id: string) => {
      const { data } = await db.from("documents").select("contenu").eq("devis_id", id).maybeSingle();
      return data && URL.createObjectURL(new Blob([Uint8Array.from(atob(data.contenu), (c) => c.charCodeAt(0))], { type: "application/pdf" }));
    },
    envoiAuto: envoi_auto,
    envoyer: async (id: string, message?: Message) => {
      const envoi = await demanderEnvoi(db, entrepriseId, id, message);
      await recharger();
      return envoi;
    },
  };
}
