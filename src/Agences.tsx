import { FormEvent, useState } from "react";
import ApercuClient from "./components/ApercuClient";
import Capture from "./components/Capture";
import { ALire } from "./components/Cartes";
import { PLAFOND } from "./components/Limites";
import Icone, { NomIcone } from "./components/Icone";
import Page from "./components/Page";
import { A_PARTIR_DE, TVA } from "./lib/questions";

const SCHEMA: [string, string, NomIcone][] = [
  ["Votre agence", "Gère les devis et les relances de ses clients artisans.", "agence"],
  ["L'artisan", "Son nom, son logo, sa couleur et son adresse de réponse.", "personne"],
  ["Son client", "Reçoit la relance, répond ou se désinscrit.", "courrier"],
];

const POINTS: [string, string, NomIcone][] = [
  [
    "Le nom de votre client, en avant",
    "Le nom affiché de l'expéditeur, le logo et la couleur sont ceux de l'artisan, et les réponses arrivent sur sa propre adresse. En toute transparence : l'adresse d'envoi reste relances@echodevis.fr et les liens de signature et de désinscription pointent vers echodevis.fr. C'est ce qui permet d'envoyer des e-mails signés, depuis un domaine vérifié.",
    "personne",
  ],
  ["Un seul espace pour tous", "Vous créez chaque entreprise en quelques champs et vous voyez d'un coup d'œil ses relances et ses réponses.", "journal"],
  ["Vous fixez votre prix", "Vous vendez la relance de devis sous votre nom, au tarif que vous choisissez.", "prix"],
];

export default function Agences() {
  const [envoi, setEnvoi] = useState<{ ok?: boolean; texte: string } | null>(null);

  async function demander(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formulaire = e.currentTarget;
    setEnvoi({ texte: "Envoi en cours..." });
    const res = await fetch("/api/agence", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(formulaire))),
    }).catch(() => null);
    const corps = await res?.json().catch(() => null);
    setEnvoi({ ok: !!res?.ok, texte: corps?.texte ?? "Votre demande n'a pas pu être transmise. Vérifiez votre connexion internet, puis réessayez." });
    if (res?.ok) formulaire.reset();
  }

  return (
    <Page
      chemin="/agences"
      surtitre="Pour les agences"
      titre="Revendez la relance de devis sous votre nom."
      phrase="Pour les agences qui travaillent avec des artisans. Vous gérez les relances de vos clients : le nom affiché, le logo et la couleur sont les leurs."
      actions={
        <a className="btn clair" href="#pilote">
          Demander un pilote
        </a>
      }
      visuel={<Capture nom="courriel">L'e-mail que reçoit le client, avec des données fictives</Capture>}
    >
      <section>
        <h2>Qui fait quoi</h2>
        <ol className="schema">
          {SCHEMA.map(([titre, texte, icone]) => (
            <li key={titre}>
              <Icone nom={icone} />
              <strong>{titre}</strong>{" "}
              <span className="muted">{texte}</span>
            </li>
          ))}
        </ol>
        <dl className="garanties">
          {POINTS.map(([titre, texte, icone]) => (
            <div key={titre}>
              <dt>
                <Icone nom={icone} />
                {titre}
              </dt>
              <dd className="muted">{texte}</dd>
            </div>
          ))}
        </dl>
      </section>

      <ApercuClient />

      <section className="cote">
        <h2>À partir de 15 € HT par entreprise cliente et par mois</h2>
        <p>Tarif partenaire prévu après la phase de test. Le pilote est gratuit et sans engagement.</p>
        <dl className="deux-prix">
          <div>
            <dt>Par une agence</dt>
            <dd className="montant">15&nbsp;€&nbsp;HT</dd>
            <dd>au minimum, par mois, pour chaque entreprise cliente dont elle gère les relances</dd>
          </div>
          <div>
            <dt>Par un artisan en direct</dt>
            <dd className="montant">19&nbsp;€&nbsp;HT</dd>
            <dd>par mois, pour sa seule entreprise</dd>
          </div>
        </dl>
        <p>{`${A_PARTIR_DE} ${TVA}`}</p>
        <div className="inclus">
          <h3>Ce que le pilote comprend, et ce qu'il ne comprend pas encore</h3>
          <ul>
            <li>Votre agence a un seul compte et gère elle-même les devis et les relances de ses clients artisans.</li>
            <li>Vos clients artisans n'ont pas encore leur propre accès. L'espace que vous utilisez porte le nom ÉchoDevis.</li>
            <li>
              L'adresse d'envoi et les liens montrent echodevis.fr ; le nom affiché, le logo et la couleur restent ceux de l'entreprise cliente. Un envoi
              100 % sous le domaine de chaque client n'est pas encore proposé.
            </li>
            <li>{`Plafond d'envoi pour chaque entreprise cliente : ${PLAFOND}`}</li>
            <li>Il n'y a pas de facturation : rien ne vous est demandé pendant le pilote.</li>
          </ul>
        </div>
      </section>

      <section id="pilote" className="demande">
        <div>
          <h2>Demander un pilote</h2>
          <h3>Comment ça commence</h3>
          <ol className="parcours">
            <li>Vous envoyez votre demande. Nous répondons par e-mail sous 2 jours ouvrés, avec votre accès et une date pour en parler.</li>
            <li>Vous vous connectez à <a href="/app">votre espace</a>, puis « Ouvrir l'espace agence ». Il s'ouvre tout de suite.</li>
            <li>Vous créez chaque entreprise cliente avec son nom, son logo, sa couleur et son adresse de réponse, 5 au plus pendant le test.</li>
          </ol>
          <p>Vous avez déjà un compte ? Le bouton est dans vos réglages, sans rien nous demander.</p>
        </div>
        <form className="pile-form bloc" onSubmit={demander}>
          <label>
            Nom de l'agence
            <input name="agence" required maxLength={100} autoComplete="organization" />
          </label>
          <label>
            Adresse e-mail
            <input name="email" type="email" required maxLength={200} autoComplete="email" />
          </label>
          <label>
            Nombre de clients artisans (facultatif)
            <input name="clients" maxLength={50} />
          </label>
          <label>
            Message (facultatif)
            <textarea name="message" rows={4} maxLength={2000} />
          </label>
          <button className="btn" disabled={!!envoi && envoi.ok === undefined}>
            Envoyer la demande
          </button>
          <p role="status" className={envoi?.ok === false ? "erreur" : undefined}>
            {envoi?.texte}
          </p>
          <p className="muted petit">
            Ces informations servent seulement à vous répondre. Voir la page <a href="/confidentialite">Confidentialité</a>.
          </p>
        </form>
      </section>

      <ALire liens={["/tarifs", "/confiance", "/fonctionnement"]} />
    </Page>
  );
}
