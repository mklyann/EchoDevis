import { CSSProperties, FormEvent, useEffect, useState } from "react";
import { Session, SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "./lib/supabase";
import { ERREUR_BASE, Entreprise } from "./lib/db";
import { demanderEnvoi, useDevisSupabase } from "./useDevisSupabase";
import { CODE_PERIME, LIEN_PERIME, VALIDITE_MINUTES, emailValide, erreurConnexion, formatAttente, lireDemande } from "./lib/connexion";
import { DEMANDE_ACCES } from "./lib/contact";
import App from "./App";
import { useConfirmation } from "./components/Confirmation";
import Abonnement from "./components/Abonnement";
import Logo from "./components/Logo";
import PiedDePage from "./components/PiedDePage";

// Lu avant que Supabase ne nettoie l'adresse. Après le # : notre jeton et l'adresse e-mail, ou l'erreur d'un lien envoyé par Supabase.
const LIEN = new URLSearchParams(location.hash.slice(1));
const DEMANDE = "echodevis:demande";

export default function Espace() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_, s) => {
      setSession(s);
      // Connecté, par le lien ou par le code : le code a servi. L'adresse reste pour la prochaine fois.
      const demande = lireDemande(localStorage.getItem(DEMANDE));
      if (s && demande) localStorage.setItem(DEMANDE, JSON.stringify({ ...demande, expire: 0 }));
    });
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
      <Logo />
      <div style={{ marginTop: 24 }}>{children}</div>
      <PiedDePage />
    </div>
  );
}

function Connexion({ db }: { db: SupabaseClient }) {
  const [demande, setDemande] = useState(() => lireDemande(localStorage.getItem(DEMANDE)));
  const [email, setEmail] = useState(LIEN.get("email") ?? demande?.email ?? "");
  const codeEnCours = !!demande && demande.expire > Date.now();
  const [etape, setEtape] = useState<"lien" | "email" | "code" | "envoye">(() => {
    if (LIEN.has("jeton")) return "lien";
    // Aller lire l'e-mail fait souvent quitter ou recharger la page : le champ du code doit être encore là au retour.
    return codeEnCours && !LIEN.has("error_code") ? "code" : "email";
  });
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState(LIEN.has("error_code") ? LIEN_PERIME : "");
  const [attente, setAttente] = useState(0);
  const [envois, setEnvois] = useState(0);

  useEffect(() => {
    const jeton = LIEN.get("jeton");
    if (!jeton) return;
    LIEN.delete("jeton");
    history.replaceState(null, "", location.pathname);
    db.auth.verifyOtp({ token_hash: jeton, type: "email" }).then(({ error }) => {
      if (!error) return;
      setErreur(error.code === "otp_expired" ? LIEN_PERIME : erreurConnexion(error).texte);
      setEtape("email");
    });
  }, [db]);

  useEffect(() => {
    if (!attente) return;
    const t = setTimeout(() => setAttente(attente - 1), 1000);
    return () => clearTimeout(t);
  }, [attente]);

  // Le nombre de chiffres du code envoyé, ou rien si l'e-mail n'en contient pas.
  async function envoyer(): Promise<{ chiffres?: number; probleme?: Parameters<typeof erreurConnexion>[0] | null }> {
    const res = await fetch("/api/connexion", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    }).catch(() => null);
    if (res?.ok) return res.json();
    // Notre envoi n'est pas configuré : on se rabat sur l'e-mail de Supabase, qui ne contient qu'un lien.
    if (res?.status === 503) {
      const { error } = await db.auth.signInWithOtp({ email, options: { emailRedirectTo: `${location.origin}/app` } });
      return { probleme: error };
    }
    return { probleme: { ...(await res?.json().catch(() => null)), status: res?.status } };
  }

  async function demander(e?: FormEvent) {
    e?.preventDefault();
    if (!emailValide(email.trim())) return setErreur(erreurConnexion({ code: "email_address_invalid" }).texte);
    setOccupe(true);
    const { chiffres, probleme } = await envoyer();
    setOccupe(false);
    const traduit = probleme && erreurConnexion(probleme);
    setErreur(traduit ? traduit.texte : "");
    // L'e-mail de secours n'accepte qu'une demande par minute.
    setAttente(traduit ? traduit.attente : chiffres ? 0 : 60);
    if (probleme) return;
    if (chiffres) {
      const nouvelle = { email: email.trim(), expire: Date.now() + VALIDITE_MINUTES * 60000, chiffres };
      localStorage.setItem(DEMANDE, JSON.stringify(nouvelle));
      setDemande(nouvelle);
    }
    setEnvois(envois + 1);
    setEtape(chiffres ? "code" : "envoye");
  }

  async function verifier(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const token = String(new FormData(e.currentTarget).get("code")).replace(/\s/g, "");
    if (!/^\d+$/.test(token)) return setErreur(`Entrez les ${demande!.chiffres} chiffres du code reçu par e-mail.`);
    setOccupe(true);
    const { error } = await db.auth.verifyOtp({ email: email.trim().toLowerCase(), token, type: "email" });
    setOccupe(false);
    if (!error) return;
    // Supabase répond la même chose pour un code faux et un code expiré : l'heure de la demande les distingue.
    const perime = error.code === "otp_expired" && demande!.expire <= Date.now();
    setErreur(perime ? CODE_PERIME : erreurConnexion(error).texte);
    if (perime) setEtape("email");
  }

  const acces = (
    <p className="muted petit">
      Pas encore d'accès ? <a href={DEMANDE_ACCES}>Demandez à tester ÉchoDevis</a>.
    </p>
  );
  const alerte = (
    <p className="erreur" role="alert">
      {erreur}
    </p>
  );

  if (etape === "lien") return <Cadre>Connexion en cours...</Cadre>;

  if (etape !== "email")
    return (
      <Cadre>
        <h1>{etape === "code" ? "Entrez votre code" : "Ouvrez votre e-mail"}</h1>
        <p className="muted" role="status">
          {envois > 1 ? "Nouvel e-mail" : "E-mail"} envoyé à {email}. Vérifiez aussi vos courriers indésirables.{" "}
          {etape === "code"
            ? `Ouvrez le lien, ou recopiez ici le code à ${demande!.chiffres} chiffres. Ils expirent dans ${VALIDITE_MINUTES} minutes. Si vous en recevez plusieurs, utilisez le dernier.`
            : "Ouvrez le lien qu'il contient pour vous connecter."}
        </p>
        <form className="pile-form" onSubmit={verifier} noValidate>
          {etape === "code" && (
            <>
              <label>
                Code à {demande!.chiffres} chiffres
                <input name="code" inputMode="numeric" autoComplete="one-time-code" required autoFocus />
              </label>
              <button className="btn" disabled={occupe}>
                Se connecter
              </button>
            </>
          )}
          <button type="button" className="btn discret" disabled={occupe || attente > 0} onClick={() => demander()}>
            {attente ? `Renvoyer dans ${formatAttente(attente)}` : "Renvoyer un e-mail"}
          </button>
          {alerte}
          <p className="petit">
            <button
              type="button"
              className="lien"
              onClick={() => {
                setErreur("");
                setEtape("email");
              }}
            >
              Changer d'adresse
            </button>
          </p>
        </form>
        {acces}
      </Cadre>
    );

  return (
    <Cadre>
      <h1>Se connecter</h1>
      {erreur ? alerte : <p className="muted">Vous recevez un e-mail de connexion, sans mot de passe à retenir. Vos devis ne sont visibles que depuis votre compte.</p>}
      <form className="pile-form" onSubmit={demander} noValidate>
        <label>
          Adresse e-mail
          <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <button className="btn" disabled={occupe || attente > 0}>
          {attente ? `Réessayer dans ${formatAttente(attente)}` : "Recevoir l'e-mail de connexion"}
        </button>
        {codeEnCours && (
          <button
            type="button"
            className="btn discret"
            onClick={() => {
              setErreur("");
              setEmail(demande.email);
              setEtape("code");
            }}
          >
            J'ai déjà reçu un code
          </button>
        )}
      </form>
      <div style={{ marginTop: 20 }}>{acces}</div>
    </Cadre>
  );
}

function AvecEntreprise({ db, session }: { db: SupabaseClient; session: Session }) {
  const [entreprise, setEntreprise] = useState<Entreprise | null | undefined>(undefined);
  const [reglages, setReglages] = useState(false);
  const [test, setTest] = useState<{ texte: string; ok?: boolean } | null>(null);
  const { fenetre, confirmer } = useConfirmation();
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    db.from("entreprises")
      .select("*")
      .maybeSingle()
      .then(({ data, error }) => {
        setErreur(error ? ERREUR_BASE : "");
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
    setErreur(error ? ERREUR_BASE : "");
    if (!data) return;
    setEntreprise(data);
    setReglages(false);
  }

  async function supprimerCompte() {
    const res = await fetch("/api/compte", { method: "DELETE", headers: { Authorization: `Bearer ${session.access_token}` } }).catch(() => null);
    if (res?.ok) await db.auth.signOut({ scope: "local" });
    else setErreur("La suppression n'a pas abouti, votre compte est intact. Réessayez.");
  }

  async function envoyerTest() {
    setTest({ texte: "Envoi en cours..." });
    setTest(await demanderEnvoi(db));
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
      {entreprise && (
        <section style={{ marginTop: 32 }}>
          <h2>E-mail de test</h2>
          <p className="muted">
            Recevez à {entreprise.email_reponse} une relance telle que votre client la verrait : votre nom, votre couleur, votre signature et le lien de
            désinscription. Enregistrez d'abord vos changements.
          </p>
          <button className="btn discret" style={{ margin: "12px 0" }} disabled={!!test && test.ok === undefined} onClick={envoyerTest}>
            Envoyer un e-mail de test
          </button>
          <p role="status" className={test?.ok === false ? "erreur" : undefined}>
            {test?.texte}
          </p>
        </section>
      )}
      {entreprise && <Abonnement jeton={session.access_token} />}
      <p style={{ marginTop: 32 }}>
        <button
          className="lien sans-accord"
          onClick={() =>
            confirmer({
              titre: "Supprimer votre compte ?",
              texte: "Votre entreprise, tous vos devis, leurs relances et le journal seront effacés. Cette action est définitive.",
              action: "Supprimer mon compte",
              onConfirmer: supprimerCompte,
            })
          }
        >
          Supprimer mon compte et toutes mes données
        </button>
      </p>
      {fenetre}
    </Cadre>
  );
}

function Tableau({ db, entreprise, onReglages }: { db: SupabaseClient; entreprise: Entreprise; onReglages: () => void }) {
  const store = useDevisSupabase(db, entreprise);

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
