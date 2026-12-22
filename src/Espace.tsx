import { CSSProperties, FormEvent, useEffect, useState } from "react";
import { Session, SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "./lib/supabase";
import { Entreprise } from "./lib/db";
import { useDevisSupabase } from "./useDevisSupabase";
import App from "./App";
import PiedDePage from "./components/PiedDePage";

export default function Espace() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  if (!supabase) return <Cadre>L'application connectée n'est pas encore configurée sur ce déploiement.</Cadre>;
  if (session === undefined) return <Cadre>Chargement...</Cadre>;
  if (!session) return <Connexion db={supabase} />;
  return <AvecEntreprise db={supabase} session={session} />;
}

function Cadre({ children }: { children: React.ReactNode }) {
  return (
    <div className="app etroit">
      <a href="/">
        <img className="logo" src="/logo.png" alt="ÉchoDevis, retour à l'accueil" />
      </a>
      <div style={{ marginTop: 24 }}>{children}</div>
      <PiedDePage />
    </div>
  );
}

function Connexion({ db }: { db: SupabaseClient }) {
  const [etat, setEtat] = useState<"" | "envoi" | "envoye" | string>("");

  async function envoyer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setEtat("envoi");
    const email = String(new FormData(e.currentTarget).get("email"));
    const { error } = await db.auth.signInWithOtp({ email, options: { emailRedirectTo: `${location.origin}/app` } });
    setEtat(error ? error.message : "envoye");
  }

  return (
    <Cadre>
      <h1>Se connecter</h1>
      <p className="muted">Vous recevez un lien par e-mail, sans mot de passe à retenir. Vos devis ne sont visibles que depuis votre compte.</p>
      {etat === "envoye" ? (
        <p>Un lien de connexion vient de partir. Ouvrez-le depuis ce navigateur.</p>
      ) : (
        <form className="pile-form" onSubmit={envoyer}>
          <label>
            Adresse e-mail
            <input name="email" type="email" required />
          </label>
          <button className="btn" disabled={etat === "envoi"}>
            Recevoir un lien de connexion
          </button>
          {etat && etat !== "envoi" && <p className="erreur">{etat}</p>}
          <p className="muted petit">
            Pas encore d'accès ? <a href="mailto:yannmoukoulou@yahoo.com?subject=Tester%20%C3%89choDevis">Demandez à tester ÉchoDevis</a>.
          </p>
        </form>
      )}
    </Cadre>
  );
}

function AvecEntreprise({ db, session }: { db: SupabaseClient; session: Session }) {
  const [entreprise, setEntreprise] = useState<Entreprise | null | undefined>(undefined);
  const [reglages, setReglages] = useState(false);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    db.from("entreprises")
      .select("*")
      .maybeSingle()
      .then(({ data, error }) => {
        setErreur(error?.message ?? "");
        setEntreprise(data);
      });
  }, [db]);

  async function enregistrer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const valeurs = { ...f, logo_url: f.logo_url || null, envoi_auto: f.envoi_auto === "on" };
    const table = db.from("entreprises");
    const { data, error } = await (
      entreprise ? table.update(valeurs).eq("id", entreprise.id) : table.insert({ ...valeurs, proprietaire: session.user.id })
    )
      .select()
      .single();
    setErreur(error?.message ?? "");
    if (!data) return;
    setEntreprise(data);
    setReglages(false);
  }

  async function supprimerCompte() {
    if (!confirm("Supprimer votre compte, vos devis et vos relances ? Cette action est définitive.")) return;
    const res = await fetch("/api/compte", { method: "DELETE", headers: { Authorization: `Bearer ${session.access_token}` } }).catch(() => null);
    if (res?.ok) await db.auth.signOut({ scope: "local" });
    else setErreur("La suppression n'a pas abouti, votre compte est intact. Réessayez.");
  }

  if (entreprise === undefined) return <Cadre>Chargement...</Cadre>;
  if (entreprise && !reglages) return <Tableau db={db} entreprise={entreprise} onReglages={() => setReglages(true)} />;

  return (
    <Cadre>
      <h1>{entreprise ? "Réglages" : "Votre entreprise"}</h1>
      <p className="muted">Ces informations signent les relances et habillent votre espace, les e-mails automatiques et la page de désinscription.</p>
      <form className="pile-form" onSubmit={enregistrer}>
        <label>
          Nom de l'entreprise
          <input name="nom" required defaultValue={entreprise?.nom} />
        </label>
        <label>
          Signataire des relances
          <input name="signataire" required defaultValue={entreprise?.signataire} />
        </label>
        <label>
          Téléphone
          <input name="telephone" defaultValue={entreprise?.telephone} />
        </label>
        <label>
          Adresse qui reçoit les réponses des clients
          <input name="email_reponse" type="email" required defaultValue={entreprise?.email_reponse ?? session.user.email} />
        </label>
        <label>
          Logo (adresse d'une image, facultatif)
          <input name="logo_url" type="url" defaultValue={entreprise?.logo_url ?? ""} />
        </label>
        <label>
          Couleur
          <input name="couleur" type="color" defaultValue={entreprise?.couleur ?? "#1f5f4a"} />
        </label>
        <label className="case">
          <input name="envoi_auto" type="checkbox" defaultChecked={entreprise?.envoi_auto} />
          Envoyer les relances automatiquement chaque matin (seulement aux clients qui ont donné leur accord)
        </label>
        <button className="btn">{entreprise ? "Enregistrer" : "Créer mon espace"}</button>
        {entreprise && (
          <button type="button" className="btn discret" onClick={() => setReglages(false)}>
            Annuler
          </button>
        )}
        {erreur && <p className="erreur">{erreur}</p>}
      </form>
      <p style={{ marginTop: 32 }}>
        <button className="lien sans-accord" onClick={supprimerCompte}>
          Supprimer mon compte et toutes mes données
        </button>
      </p>
    </Cadre>
  );
}

function Tableau({ db, entreprise, onReglages }: { db: SupabaseClient; entreprise: Entreprise; onReglages: () => void }) {
  const store = useDevisSupabase(db, entreprise.id);

  return (
    <div style={{ "--accent": entreprise.couleur, "--bouton": entreprise.couleur, "--bouton-texte": "#fff" } as CSSProperties}>
      <App
        store={store}
        artisan={{ entreprise: entreprise.nom, signataire: entreprise.signataire, telephone: entreprise.telephone }}
        entete={
          <>
            {entreprise.logo_url && <img className="logo-client" src={entreprise.logo_url} alt="" />}
            <h1>{entreprise.nom}</h1>
            <p className="muted">
              {entreprise.envoi_auto ? "Relances envoyées automatiquement chaque matin." : "Relances préparées ici, envoyées depuis votre messagerie."}
            </p>
          </>
        }
        actions={
          <>
            <button className="btn discret" onClick={onReglages}>
              Réglages
            </button>
            <button className="btn discret" onClick={() => db.auth.signOut()}>
              Se déconnecter
            </button>
          </>
        }
      >
        {store.erreur && <p className="erreur">{store.erreur}</p>}
      </App>
    </div>
  );
}
