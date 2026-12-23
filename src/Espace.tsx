import { CSSProperties, FormEvent, useEffect, useState } from "react";
import { Session, SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "./lib/supabase";
import { ERREUR_BASE, Entreprise } from "./lib/db";
import { demanderEnvoi, useDevisSupabase } from "./useDevisSupabase";
import { ATTENTE_ESSAIS, CODE_PERIME, LIEN_PERIME, VALIDITE_MINUTES, emailValide, erreurConnexion, formatAttente, lireDemande } from "./lib/connexion";
import { DEMANDE_ACCES } from "./lib/contact";
import { TypeAlerte } from "./lib/types";
import { todayIso } from "./lib/dates";
import { PLAFOND_JOUR } from "./lib/relances";
import App, { Depart } from "./App";
import EspaceAgence, { Agence } from "./components/EspaceAgence";
import { useConfirmation } from "./components/Confirmation";
import ChampLogo, { ChoixLogo } from "./components/ChampLogo";
import Abonnement from "./components/Abonnement";
import Logo from "./components/Logo";
import LogoClient from "./components/LogoClient";
import { verifierAdresse } from "./lib/logo";
import { SITE } from "./lib/site";
import EnTete from "./components/EnTete";
import PiedDePage from "./components/PiedDePage";
import { connecte } from "./lib/session";

// Lu avant que Supabase ne nettoie l'adresse. Après le # : notre jeton et l'adresse e-mail, ou l'erreur d'un lien envoyé par Supabase.
const LIEN = new URLSearchParams(location.hash.slice(1));
const DEMANDE = "echodevis:demande";
// Lien d'une alerte : l'entreprise et le devis à ouvrir.
const VERS = new URLSearchParams(location.search);
const NOUVELLE = "nouvelle";

const ALERTES: [`alerte_${TypeAlerte}`, string][] = [
  ["alerte_desinscription", "Un client se désinscrit"],
  ["alerte_signature", "Un devis est signé en ligne"],
  ["alerte_echec", "Une relance du matin n'a pas pu être envoyée"],
];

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

function Cadre({ children, entreprise }: { children: React.ReactNode; entreprise?: Entreprise }) {
  // Sans session, c'est encore une page du site : même en-tête.
  if (!connecte())
    return (
      <div className="app accueil vitrine">
        <EnTete chemin="/app" />
        <main id="contenu" tabIndex={-1} className="connexion espace">
          <div className="bloc">{children}</div>
        </main>
        <PiedDePage />
      </div>
    );
  return (
    <div className="app etroit espace">
      <LogoClient url={entreprise?.logo_url} sinon={<Logo />} />
      <div style={{ marginTop: 24 }}>{children}</div>
      <PiedDePage />
    </div>
  );
}

// Secondes restantes avant de pouvoir réessayer, telles que le serveur les donne.
function useDecompte() {
  const [attente, setAttente] = useState(0);
  useEffect(() => {
    if (!attente) return;
    const t = setTimeout(() => setAttente(attente - 1), 1000);
    return () => clearTimeout(t);
  }, [attente]);
  return [attente, setAttente] as const;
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
  const [attente, setAttente] = useDecompte();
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
      const { error } = await db.auth.signInWithOtp({ email, options: { emailRedirectTo: `${SITE}/app` } });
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
    // Le délai s'affiche une seule fois, sur le bouton qui le décompte.
    setErreur(traduit ? (traduit.attente ? "Trop de demandes à la suite." : traduit.texte) : "");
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
          {`${envois > 1 ? "Nouvel e-mail" : "E-mail"} envoyé à ${email}. Vérifiez aussi vos courriers indésirables. `}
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
  const [entreprises, setEntreprises] = useState<Entreprise[] | null>(null);
  const [agence, setAgence] = useState<Agence | null>(null);
  // L'entreprise ouverte. Une agence peut aussi être sur sa liste (null) ou en train d'en créer une.
  const [ouverte, setOuverte] = useState<string | null>(VERS.get("entreprise"));
  const [depart, setDepart] = useState<Depart | undefined>(() => (VERS.has("devis") ? { vue: "devis", recherche: VERS.get("devis") } : undefined));
  const [reglages, setReglages] = useState(false);
  // Logo choisi dans le formulaire, tant qu'il n'est pas enregistré.
  const [logo, setLogo] = useState<ChoixLogo | null>(null);
  // Résultat de l'essai et de l'alerte de test, affiché sous son bouton.
  const [test, setTest] = useState<{ essai: boolean; texte: string; ok?: boolean } | null>(null);
  const [attente, setAttente] = useDecompte();
  const { fenetre, confirmer } = useConfirmation();
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    // Sans la table des agences (base pas encore à jour), le compte est celui d'une entreprise seule.
    Promise.all([db.from("entreprises").select("*").order("nom"), db.from("agences").select("*").maybeSingle()]).then(([liste, a]) => {
      setErreur(liste.error ? ERREUR_BASE : "");
      setAgence(a.data);
      setEntreprises(liste.data);
    });
  }, [db]);

  const entreprise = entreprises?.find((e) => e.id === ouverte) ?? (agence ? undefined : entreprises?.[0]);

  // Absentes tant que la base n'est pas à jour.
  const avecAlertes = entreprise?.alerte_signature !== undefined;

  function aller(id: string | null) {
    setOuverte(id);
    setReglages(false);
    setDepart(undefined);
    setTest(null);
    setErreur("");
    setLogo(null);
  }

  async function enregistrer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const probleme = logo?.url ? await verifierAdresse(logo.url) : "";
    if (probleme) return setErreur(probleme);
    const valeurs = {
      ...f,
      ...(logo && { logo_url: logo.url || null }),
      envoi_auto: f.envoi_auto === "oui",
      ...(avecAlertes && Object.fromEntries(ALERTES.map(([cle]) => [cle, cle in f]))),
    };
    const { data: enregistree, error } = await (
      entreprise ? db.from("entreprises").update(valeurs).eq("id", entreprise.id) : db.from("entreprises").insert({ ...valeurs, proprietaire: session.user.id })
    )
      .select()
      .single();
    setErreur(error ? ERREUR_BASE : "");
    if (!enregistree) return;
    let data: Entreprise = enregistree;
    if (logo?.fichier) {
      const depot = await db.from("logos").upsert({ entreprise_id: data.id, contenu: logo.fichier.split(",")[1] });
      const suite = depot.error ? null : await db.from("entreprises").update({ logo_url: `${SITE}/api/logo?e=${data.id}&v=${Date.now()}` }).eq("id", data.id).select().single();
      if (suite?.data) data = suite.data;
      else {
        setEntreprises([...entreprises!.filter((x) => x.id !== data.id), data]);
        setOuverte(data.id);
        setReglages(true);
        return setErreur("Vos réglages sont enregistrés, mais pas le logo. Réessayez avec « Enregistrer ».");
      }
    } else if (logo) await db.from("logos").delete().eq("entreprise_id", data.id);
    setEntreprises([...entreprises!.filter((x) => x.id !== data.id), data].sort((a, b) => a.nom.localeCompare(b.nom)));
    aller(data.id);
  }

  async function supprimerCompte() {
    const res = await fetch("/api/compte", { method: "DELETE", headers: { Authorization: `Bearer ${session.access_token}` } }).catch(() => null);
    if (res?.ok) await db.auth.signOut({ scope: "local" });
    else setErreur("La suppression n'a pas abouti, votre compte est intact. Réessayez.");
  }

  async function tester(essai: boolean) {
    setTest({ essai, texte: "Envoi en cours..." });
    const envoi = await demanderEnvoi(db, entreprise!.id, essai ? { essai } : { alerte: true });
    setTest({ essai, ...envoi });
    setAttente(envoi.attente ?? 0);
  }

  async function ouvrirAgence(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const nom = String(new FormData(e.currentTarget).get("agence")).trim();
    const { data, error } = await db.from("agences").insert({ proprietaire: session.user.id, nom }).select().single();
    if (error) return setErreur(ERREUR_BASE);
    setAgence(data);
    aller(null);
  }

  const resultat = (essai: boolean) => (
    <p role="status" className={test?.ok === false ? "erreur" : undefined}>
      {test?.essai === essai && test.texte}
      {test?.essai === essai && attente > 0 && ` Réessayez dans ${formatAttente(attente)}.`}
    </p>
  );
  const enCours = (!!test && test.ok === undefined) || attente > 0;

  if (!entreprises) return <Cadre>{erreur || "Chargement..."}</Cadre>;

  const suppression = (
    <p>
      <button
        className="lien sans-accord"
        onClick={() =>
          confirmer({
            titre: "Supprimer votre compte ?",
            texte: `${agence ? "Toutes les entreprises de votre agence, leurs" : "Votre entreprise, tous vos"} devis, leurs relances et le journal seront effacés. Cette action est définitive.`,
            action: "Supprimer mon compte",
            onConfirmer: supprimerCompte,
          })
        }
      >
        Supprimer mon compte et toutes mes données
      </button>
    </p>
  );

  if (entreprise && !reglages)
    return (
      <Tableau
        key={entreprise.id}
        db={db}
        entreprise={entreprise}
        depart={depart}
        onReglages={() => {
          setDepart(undefined);
          setReglages(true);
        }}
        onListe={agence ? () => aller(null) : undefined}
      />
    );
  if (agence && !entreprise && ouverte !== NOUVELLE)
    return (
      <EspaceAgence db={db} agence={agence} entreprises={entreprises} onOuvrir={aller} onCreer={() => aller(NOUVELLE)}>
        {erreur && <p className="erreur" role="alert">{erreur}</p>}
        <section className="bloc a-part">
          <h2>Supprimer le compte</h2>
          {suppression}
        </section>
        {fenetre}
      </EspaceAgence>
    );

  return (
    <Cadre entreprise={entreprise}>
      <h1>{entreprise ? "Réglages" : agence ? "Nouvelle entreprise cliente" : "Votre entreprise"}</h1>
      <p className="muted">Ces informations signent les relances et habillent l'espace, les e-mails automatiques et la page de désinscription.</p>
      {entreprise && (
        <nav className="ancres" aria-label="Sections des réglages">
          {SECTIONS.filter(([id]) => (id !== "alertes" || avecAlertes) && (id !== "danger" || !agence)).map(([id, titre]) => (
            <a key={id} href={`#${id}`}>
              {titre}
            </a>
          ))}
        </nav>
      )}
      <form className="pile-form" onSubmit={enregistrer}>
        <div className="bloc">
        <h2 id="identite">Identité</h2>
        <label>
          Nom de l'entreprise, affiché comme expéditeur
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
          <input name="email_reponse" type="email" required defaultValue={entreprise?.email_reponse ?? (agence ? "" : session.user.email)} />
        </label>
        </div>
        <div className="bloc">
        <h2 id="logo">Logo et couleur</h2>
        <ChampLogo choix={logo ?? { url: entreprise?.logo_url ?? "" }} onChoix={setLogo} />
        <label>
          Couleur
          <input name="couleur" type="color" defaultValue={entreprise?.couleur ?? "#1f5f4a"} />
        </label>
        </div>
        <fieldset className="modes bloc" id="envoi">
          <legend>Envoi des relances</legend>
          <label>
            <input type="radio" name="envoi_auto" value="non" defaultChecked={!entreprise?.envoi_auto} />
            <span>
              <strong>Je valide chaque relance</strong>
              <br />
              ÉchoDevis prépare le message, vous le relisez, et seul votre clic déclenche l'envoi.
            </span>
          </label>
          <label>
            <input type="radio" name="envoi_auto" value="oui" defaultChecked={entreprise?.envoi_auto} />
            <span>
              <strong>Envoi automatique</strong>
              <br />
              Les relances dues sont envoyées chaque matin entre 8 h et 10 h (heure de Paris), seulement aux clients qui ont donné leur accord.
            </span>
          </label>
          <p className="muted petit">Vous pouvez changer à tout moment : devis, relances et journal sont conservés.</p>
        </fieldset>
        {entreprise && <Plafond key={test?.texte} db={db} entreprise={entreprise.id} />}
        {avecAlertes && (
          <fieldset className="modes bloc" id="alertes">
            <legend>Alertes par e-mail</legend>
            {ALERTES.map(([cle, texte]) => (
              <label key={cle}>
                <input type="checkbox" name={cle} defaultChecked={entreprise![cle]} />
                <span>{texte}</span>
              </label>
            ))}
            <p className="muted petit">
              Envoyées à {session.user.email}, toutes activées par défaut, et notées dans le journal. La réponse d'un client ne déclenche pas d'alerte :
              elle arrive directement à {entreprise!.email_reponse}.
            </p>
          </fieldset>
        )}
        <button className="btn">{entreprise ? "Enregistrer" : "Créer mon espace"}</button>
        {(entreprise || agence) && (
          <button type="button" className="btn discret" onClick={() => (entreprise ? (setReglages(false), setLogo(null)) : aller(null))}>
            Annuler
          </button>
        )}
        {erreur && <p className="erreur" role="alert">{erreur}</p>}
      </form>
      {entreprise && (
        <section id="essai" className="bloc" style={{ marginTop: 32 }}>
          <h2>Essayer comme un client</h2>
          <p className="muted">
            Recevez à {entreprise.email_reponse} un devis d'essai tel que votre client le verrait : signez-le, ou désinscrivez-vous. Les relances
            s'arrêtent, l'alerte vous parvient et le journal garde la preuve, comme pour un vrai devis. Aucun client ne reçoit rien. Enregistrez d'abord vos
            changements.
          </p>
          <p className="muted petit">
            Le devis d'essai et l'alerte de test partagent la même limite : 3 envois sans attente, puis {ATTENTE_ESSAIS} minutes entre deux.
          </p>
          <button className="btn discret" style={{ margin: "12px 0" }} disabled={enCours} onClick={() => tester(true)}>
            Envoyer un devis d'essai
          </button>
          {resultat(true)}
          {avecAlertes && (
            <>
              <button className="btn discret" style={{ margin: "12px 0" }} disabled={enCours} onClick={() => tester(false)}>
                Envoyer une alerte de test
              </button>
              {resultat(false)}
            </>
          )}
        </section>
      )}
      {entreprise && !agence && <Abonnement jeton={session.access_token} />}
      {!agence && (!entreprise || avecAlertes) && (
        <section id="agence" className="bloc" style={{ marginTop: 32 }}>
          <h2>Vous êtes une agence ?</h2>
          <p className="muted">
            Gérez plusieurs entreprises depuis ce compte, chacune avec son nom, son logo, sa couleur et son adresse de réponse. Jusqu'à 5 pendant la
            phase de test.{entreprise && ` ${entreprise.nom} reste dans votre liste.`}
          </p>
          <form className="pile-form" onSubmit={ouvrirAgence}>
            <label>
              Nom de l'agence
              <input name="agence" required maxLength={100} />
            </label>
            <button className="btn discret">Ouvrir l'espace agence</button>
          </form>
        </section>
      )}
      {!agence && (
        <section id="danger" className="bloc" style={{ marginTop: 32 }}>
          <h2>Supprimer le compte</h2>
          {suppression}
        </section>
      )}
      {fenetre}
    </Cadre>
  );
}

const SECTIONS = [
  ["identite", "Identité"],
  ["logo", "Logo"],
  ["envoi", "Envoi"],
  ["alertes", "Alertes"],
  ["essai", "Essai"],
  ["danger", "Suppression"],
];

function Plafond({ db, entreprise }: { db: SupabaseClient; entreprise: string }) {
  const [envois, setEnvois] = useState<number | null>(null);

  useEffect(() => {
    db.from("relances")
      .select("id, devis!inner(entreprise_id)", { count: "exact", head: true })
      .eq("devis.entreprise_id", entreprise)
      .eq("date", todayIso())
      .or("envoi_auto.eq.true,validee.eq.true")
      .then(({ count }) => setEnvois(count));
  }, [db, entreprise]);

  return (
    <p className="muted petit">
      {`Plafond : ${PLAFOND_JOUR} e-mails de relance par jour pour cette entreprise, devis d'essai compris`}
      {envois !== null && `. Aujourd'hui, ${envois} envoyé${envois > 1 ? "s" : ""}, il en reste ${Math.max(0, PLAFOND_JOUR - envois)}`}.
    </p>
  );
}

type TableauProps = { db: SupabaseClient; entreprise: Entreprise; depart?: Depart; onReglages: () => void; onListe?: () => void };

function Tableau({ db, entreprise, depart, onReglages, onListe }: TableauProps) {
  const store = useDevisSupabase(db, entreprise);

  return (
    <div className="connecte" style={{ "--accent": entreprise.couleur, "--bouton": entreprise.couleur, "--bouton-texte": "#fff" } as CSSProperties}>
      <App
        store={store}
        depart={depart}
        artisan={{ entreprise: entreprise.nom, signataire: entreprise.signataire, telephone: entreprise.telephone }}
        entete={
          <>
            <LogoClient url={entreprise.logo_url} sinon={<Logo lien={false} />} />
            <h1>{entreprise.nom}</h1>
            <p className="muted">
              {entreprise.envoi_auto ? "Envoi automatique : les relances dues sont expédiées chaque matin." : "Vous gardez la main : chaque relance attend votre validation."}
            </p>
          </>
        }
        actions={
          <>
            {onListe && (
              <button className="btn discret" onClick={onListe}>
                Toutes les entreprises
              </button>
            )}
            <button className="btn discret" onClick={onReglages}>
              Réglages
            </button>
            <button className="btn discret" onClick={() => db.auth.signOut()}>
              Se déconnecter
            </button>
          </>
        }
      >
        {store.erreur && <p className="erreur" role="alert">{store.erreur}</p>}
      </App>
    </div>
  );
}
