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

  async function creer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const { data, error } = await db
      .from("entreprises")
      .insert({ ...f, logo_url: f.logo_url || null, envoi_auto: f.envoi_auto === "on", proprietaire: session.user.id })
      .select()
      .single();
    setErreur(error?.message ?? "");
    if (data) setEntreprise(data);
  }

  if (entreprise === undefined) return <Cadre>Chargement...</Cadre>;
  if (!entreprise)
    return (
      <Cadre>
        <h1>Votre entreprise</h1>
        <p className="muted">Ces informations signent les relances et habillent votre espace.</p>
        <form className="pile-form" onSubmit={creer}>
          <label>
            Nom de l'entreprise
            <input name="nom" required />
          </label>
          <label>
            Signataire des relances
            <input name="signataire" required />
          </label>
          <label>
            Téléphone
            <input name="telephone" />
          </label>
          <label>
            Adresse qui reçoit les réponses des clients
            <input name="email_reponse" type="email" required defaultValue={session.user.email} />
          </label>
          <label>
            Logo (adresse d'une image, facultatif)
            <input name="logo_url" type="url" />
          </label>
          <label>
            Couleur
            <input name="couleur" type="color" defaultValue="#1f5f4a" />
          </label>
          <label className="case">
            <input name="envoi_auto" type="checkbox" />
            Envoyer les relances automatiquement chaque matin (seulement aux clients qui ont donné leur accord)
          </label>
          <button className="btn">Créer mon espace</button>
          {erreur && <p className="erreur">{erreur}</p>}
        </form>
      </Cadre>
    );

  return <Tableau db={db} entreprise={entreprise} />;
}

function Tableau({ db, entreprise }: { db: SupabaseClient; entreprise: Entreprise }) {
  const store = useDevisSupabase(db, entreprise.id);

  return (
    <div style={{ "--accent": entreprise.couleur } as CSSProperties}>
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
          <button className="btn discret" onClick={() => db.auth.signOut()}>
            Se déconnecter
          </button>
        }
      >
        {store.erreur && <p className="erreur">{store.erreur}</p>}
      </App>
    </div>
  );
}
