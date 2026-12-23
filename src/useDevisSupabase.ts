import { useCallback, useEffect, useState } from "react";
import { SupabaseClient } from "@supabase/supabase-js";
import { AlerteEnvoyee, Brouillons, Devis, Reglages, Relance, Statut, aRepondu } from "./lib/types";
import { ERREUR_BASE, Entreprise, LigneDevis, versDevis, versLigne } from "./lib/db";
import { todayIso } from "./lib/dates";
import { avecSignatures } from "./lib/signature";
import { Envoi, Message, Store } from "./App";

// Demande au serveur la relance due d'un devis (avec le message validé), l'essai complet ou une alerte de test.
export async function demanderEnvoi(db: SupabaseClient, entreprise: string, demande: ({ devis: string } & Partial<Message>) | { essai: true } | { alerte: true }): Promise<Envoi> {
  const { data } = await db.auth.getSession();
  const res = await fetch("/api/envoi", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token}` },
    body: JSON.stringify({ entreprise, ...demande }),
  }).catch(() => null);
  const corps = await res?.json().catch(() => null);
  return { ok: !!res?.ok, attente: corps?.attente, texte: corps?.texte ?? "Le serveur ne répond pas. Vérifiez dans le journal si l'e-mail a été envoyé avant de réessayer." };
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
  const [brouillons, setBrouillons] = useState<Brouillons>({});
  const [alertesTest, setAlertesTest] = useState<AlerteEnvoyee[]>([]);

  // shortcut: l'API renvoie 1000 lignes au plus, paginer quand une entreprise approche ce nombre de devis.
  const recharger = useCallback(async () => {
    const [{ data, error }, documents, signatures, alertes, tests] = await Promise.all([
      db.from("devis").select("*, relances(*)").eq("entreprise_id", entrepriseId).order("date_envoi", { ascending: false }),
      db.from("documents").select("devis_id, nom, devis!inner()").eq("devis.entreprise_id", entrepriseId),
      db.from("signatures").select("devis_id, signataire, signe_le, ip, empreinte, devis!inner()").eq("devis.entreprise_id", entrepriseId),
      db.from("alertes").select("devis_id, type, envoyee_le, echec, devis!inner()").eq("devis.entreprise_id", entrepriseId),
      db.from("alertes").select("type, envoyee_le, echec").eq("entreprise_id", entrepriseId),
    ]);
    setErreur(error ? ERREUR_BASE : "");
    if (!data) return;
    setAlertesTest((tests.data ?? []).map((a) => ({ type: a.type, date: a.envoyee_le, echec: a.echec })));
    const parDevis = new Map<string, AlerteEnvoyee[]>();
    for (const a of alertes.data ?? []) parDevis.set(a.devis_id, [...(parDevis.get(a.devis_id) ?? []), { type: a.type, date: a.envoyee_le, echec: a.echec }]);
    const lus = (data as LigneDevis[]).map((l) => ({ ...versDevis(l), alertes: parDevis.get(l.id) }));
    setDevis(avecSignatures(lus, documents.data, signatures.data, email_reponse));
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
    alertesTest,
    brouillons,
    setBrouillons,
    erreur,
    ajouter: (devis: Devis[]) => ecrire(db.from("devis").insert(devis.map((d) => versLigne(d, entrepriseId)))),
    relancer: (id: string, r: Relance) => ecrire(db.from("relances").insert({ devis_id: id, ...r })),
    annulerRelance: (id: string, date: string) => ecrire(db.from("relances").delete().eq("devis_id", id).eq("date", date)),
    changerStatut: (id: string, statut: Statut, dateReponse = aRepondu(statut) ? todayIso() : undefined) =>
      ecrire(db.from("devis").update({ statut, date_reponse: dateReponse ?? null }).eq("id", id)),
    regler: (id: string, { consentement, nePasRelancer }: Reglages) =>
      ecrire(db.from("devis").update({ consentement, ne_pas_relancer: nePasRelancer }).eq("id", id)),
    supprimer: (id: string) => ecrire(db.from("devis").update({ supprime_le: todayIso() }).eq("id", id)),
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
      const envoi = await demanderEnvoi(db, entrepriseId, { devis: id, ...message });
      await recharger();
      return envoi;
    },
  };
}
