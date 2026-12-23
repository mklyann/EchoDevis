import { ReactNode } from "react";
import Faq from "./components/Faq";
import Page from "./components/Page";
import Limites from "./components/Limites";
import Preuves from "./components/Preuves";
import { CONTACT, DEMANDE_ACCES } from "./lib/contact";

const COLONNES = ["Logiciel", "Prix par mois", "Relance par", "Accord du client exigé", "Signature en ligne", "Reprise de devis existants", "Démo sans compte"];
export const QUESTIONS: [string, string][] = [
  ["Que comprend la phase de test gratuite ?", "Tout l'outil : relances validées ou automatiques, import PDF et CSV, journal, désinscription. La limite est de 20 e-mails de relance par jour et par entreprise, devis d'essai compris."],
  ["Que se passe-t-il à la fin du test ?", "Vous êtes prévenu avant. Rien n'est facturé sans votre accord, et vous pouvez arrêter et supprimer votre compte."],
  ["La signature en ligne est-elle comprise ?", "Elle est encore à l'essai : seul un devis que vous vous adressez à vous-même peut être signé. Elle s'ouvrira à vos clients après l'avis d'un juriste."],
  ["Et pour une agence qui gère plusieurs artisans ?", "Le tarif partenaire prévu commence à 15 € par client et par mois. Le pilote est gratuit."],
];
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
            <p className="montant">Gratuit</p>
            <p>Rien n'est facturé sans votre accord, et vous pouvez arrêter et supprimer votre compte.</p>
          </article>
          <article className="bloc principale">
            <p className="badge">Gratuit pendant le test</p>
            <h2>ÉchoDevis</h2>
            <p className="montant">
              19&nbsp;€ <small>par mois, après le test</small>
            </p>
            <p>Un seul prix par entreprise, sans engagement.</p>
            <ul className="coches encadre">
              <li>Relances validées ou automatiques</li>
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
              <small>À partir de</small> 15&nbsp;€ <small>par client et par mois</small>
            </p>
            <p>Tarif partenaire prévu après la phase de test. Le pilote est gratuit et sans engagement.</p>
            <a href="/agences">Voir l'offre pour les agences</a>
          </article>
        </div>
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

      <section>
        <h2>Vous gérez plusieurs artisans ?</h2>
        <p>
          <a href="/agences">Voir l'offre pour les agences</a>, ou lire les{" "}
          <a href="/guides">guides de relance par métier</a>.
        </p>
      </section>

      <Preuves />

      <Faq questions={QUESTIONS} />
    </Page>
  );
}
