import { ReactNode } from "react";
import { ALire } from "./components/Cartes";
import Faq from "./components/Faq";
import Page from "./components/Page";
import Limites from "./components/Limites";
import Preuves from "./components/Preuves";
import { CONTACT, DEMANDE_ACCES } from "./lib/contact";
import { DEUX_TARIFS, QUESTIONS } from "./lib/questions";
import { PLAFOND_JOUR } from "./lib/relances";

const COLONNES = ["Logiciel", "Prix par mois", "Relance par", "Accord du client exigé", "Signature en ligne", "Reprise de devis existants", "Démo sans compte"];
const NI = "Non indiqué";

// Relevé le 22 décembre 2026 sur les pages publiques de chaque éditeur. À refaire avant chaque changement de date.
const LOGICIELS: [ReactNode, ...string[]][] = [
  ["ÉchoDevis", "Gratuit pendant le test, puis 19 €", "E-mail", "Oui", "À l'essai, pas encore ouverte aux clients", "PDF et CSV", "Oui"],
  [<a href="https://artisan-relance.jercat.fr/tarifs">Artisan Relance</a>, "Gratuit au lancement, puis 9,99 € annoncés (TVA non applicable)", "E-mail", NI, NI, NI, "Démonstration sur demande"],
  [<a href="https://www.relance-devis.fr/tarifs">Relance-Devis</a>, "Gratuit jusqu'à 5 devis actifs, puis 12,90 € ou 19,90 € (HT ou TTC non précisé)", "E-mail", NI, NI, "Détection dans la boîte mail", NI],
  [<a href="https://holey.fr/#tarifs">Holey</a>, "29,88 € TTC (24,90 € HT)", "E-mail et SMS, 30 SMS inclus puis 0,15 € l'unité", NI, "Oui", NI, NI],
  [<a href="https://ansonpower.io/#tarifs">Anson Power, offre Standard</a>, "118,80 € TTC (99 € HT)", "E-mail, SMS et WhatsApp, ces deux derniers facturés à l'usage", NI, NI, NI, NI],
];

export default function Tarifs() {
  return (
    <Page
      chemin="/tarifs"
      surtitre="Tarifs"
      icone="prix"
      titre={<>Gratuit pendant le test, puis 19&nbsp;€ par mois.</>}
      phrase="Un seul prix par entreprise, sans engagement. Rien ne sera facturé sans votre accord."
      actions={
        <a className="btn clair" href={DEMANDE_ACCES}>
          Demander un accès
        </a>
      }
    >
      <section>
        <div className="cartes offres">
          <article className="bloc">
            <h2>Phase de test</h2>
            <p className="montant">
              Gratuit <small>puis 19&nbsp;€ par mois</small>
            </p>
            <p>Rien n'est facturé sans votre accord, et vous pouvez arrêter et supprimer votre compte.</p>
            <ul className="coches encadre">
              <li>Tout l'outil est compris</li>
              <li>{`${PLAFOND_JOUR} e-mails de relance par jour`}</li>
              <li>Vous êtes prévenu avant la fin</li>
              <li>Sans engagement</li>
            </ul>
            <a className="btn discret" href="/demo">
              Essayer la démo
            </a>
          </article>
          <article className="bloc principale">
            <p className="badge">Gratuit pendant le test</p>
            <h2>ÉchoDevis</h2>
            <p className="montant">
              19&nbsp;€ <small>par mois, après le test</small>
            </p>
            <p>Un seul prix par entreprise, sans engagement.</p>
            <ul className="coches encadre">
              <li>Envoi validé ou automatique</li>
              <li>Import PDF et CSV</li>
              <li>Journal</li>
              <li>Désinscription</li>
            </ul>
            <a className="btn" href={DEMANDE_ACCES}>
              Demander un accès
            </a>
          </article>
          <article className="bloc">
            <h2>Pour les agences</h2>
            <p className="montant">
              <small>À partir de</small> 15&nbsp;€ <small>par entreprise cliente et par mois</small>
            </p>
            <p>Tarif partenaire prévu après la phase de test. Le pilote est gratuit et sans engagement.</p>
            <ul className="coches encadre">
              <li>Un compte pour l'agence</li>
              <li>5 entreprises au plus en test</li>
              <li>Leur nom, logo et couleur</li>
              <li>Pilote sans facturation</li>
            </ul>
            <a className="btn discret" href="/agences">
              Voir l'offre pour les agences
            </a>
          </article>
        </div>
        <p className="encadre deux-tarifs">{DEUX_TARIFS}</p>
      </section>

      <section>
        <h2>Ce qu'il faut savoir avant de commencer</h2>
        <Limites />
      </section>

      <section>
        <h2>Comparer avant de choisir</h2>
        <p>
          Prix de l'offre mensuelle sans engagement qui comprend la relance de devis, pour une entreprise. Relevé le 22 décembre 2026 sur les
          pages publiques de chaque éditeur : le nom de chaque logiciel mène à la source.
        </p>
        <div className="table-conteneur comparatif">
          <table className="empilable">
            <thead>
              <tr>
                {COLONNES.map((c) => (
                  <th key={c}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {LOGICIELS.map((ligne, i) => (
                <tr key={i} className={i ? undefined : "nous"}>
                  {ligne.map((valeur, j) => (
                    <td key={j} data-label={COLONNES[j]} className={valeur === NI ? "muted" : undefined}>
                      {j ? valeur : <strong>{valeur}</strong>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="petit muted" style={{ marginTop: 16 }}>
          <li>« Non indiqué » veut dire que la page consultée n'en parle pas, pas que la fonction n'existe pas.</li>
          <li>Les prix TTC sont calculés avec une TVA à 20 % quand l'éditeur ne les donne pas. La page de Relance-Devis a été lue dans une copie du 14 novembre 2026.</li>
          <li>Holey et Anson Power font plus que la relance, dont la création de devis : comparez selon votre besoin.</li>
          <li>
            Une erreur ou un prix qui a changé ? Écrivez à <a href={`mailto:${CONTACT}`}>{CONTACT}</a>, nous corrigerons.
          </li>
        </ul>
      </section>

      <Preuves />

      <Faq questions={QUESTIONS} />

      <ALire liens={["/fonctionnement", "/agences", "/guides"]} />
    </Page>
  );
}
