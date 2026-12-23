import { useState } from "react";
import Faq from "./components/Faq";
import CartesGuides from "./components/CartesGuides";
import { NomIcone } from "./components/Icone";
import Page from "./components/Page";
import { Guide as Donnees, JOURS } from "./lib/guides";

export default function Guide({ guide }: { guide: Donnees }) {
  const [copie, setCopie] = useState<{ jour: string; ok: boolean } | null>(null);
  const [envoyes, seuls, relances, signes] = guide.exemple;

  async function copier(jour: string, texte: string) {
    const ok = await navigator.clipboard.writeText(texte).then(() => true, () => false);
    setCopie({ jour, ok });
  }

  return (
    <Page
      clair
      surtitre={guide.metier}
      icone={guide.slug as NomIcone}
      titre={guide.titre}
      phrase={guide.intro}
      actions={<a href="/guides">Tous les guides de relance</a>}
    >
      <section>
        <p className="encadre">{guide.resume}</p>
        <div className="cartes">
          <div className="bloc">
            <h2>Quand relancer</h2>
            <p>{guide.moment}</p>
          </div>
          <nav className="bloc" aria-label="Trois e-mails à copier">
            <h2>Trois e-mails à copier</h2>
            <ol className="sommaire">
              {guide.modeles.map(([objet], i) => (
                <li key={JOURS[i]}>
                  <a href={`#modele-${i + 1}`}>
                    <strong>{JOURS[i]}</strong> {objet}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </div>
      </section>

      <section className="pile">
        <p>
          Comptez les jours à partir de l'envoi du devis, remplacez ce qui est entre crochets, et arrêtez dès que le client répond. Ajoutez une
          phrase pour qu'il puisse vous dire de ne plus lui écrire.
        </p>
        {guide.modeles.map(([objet, texte], i) => (
          <article key={JOURS[i]} id={`modele-${i + 1}`} className="modele">
            <h3>
              {JOURS[i]} : {objet}
            </h3>
            <blockquote>{texte.replace(/ ([?!:;»])/g, "\u00a0$1")}</blockquote>
            <button className="btn discret" aria-label={`Copier le message ${JOURS[i]}`} onClick={() => copier(JOURS[i], `${objet}\n\n${texte}`)}>
              Copier
            </button>{" "}
            <span role="status" className="petit">
              {copie?.jour === JOURS[i] && (copie.ok ? "Copié, avec son objet." : "La copie n'a pas marché : sélectionnez le texte à la main.")}
            </span>
          </article>
        ))}
      </section>

      <section>
        <h2>Ce qui fait hésiter le client</h2>
        <dl className="garanties">
          {guide.hesitations.map(([question, reponse]) => (
            <div key={question}>
              <dt>{question}</dt>
              <dd>{reponse}</dd>
            </div>
          ))}
        </dl>
        <div className="encadre">
          <h2>À éviter</h2>
          <ul>
            {guide.eviter.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      </section>

      <section>
        <h2>Compter ce que les relances apportent</h2>
        <p>
          Exemple fictif, pour montrer le calcul : sur {envoyes} devis envoyés, {seuls} clients répondent sans relance et {relances} après une
          relance. Cela fait {seuls + relances} réponses sur {envoyes}, soit {Math.round(((seuls + relances) / envoyes) * 100)} %, et {signes}{" "}
          devis signés sur {envoyes}. Gardez toujours les deux nombres à côté du pourcentage : sur si peu de devis, un seul client le fait beaucoup
          changer.
        </p>
      </section>

      <Faq questions={guide.faq} />

      <section>
        <h2>Pour aller plus loin</h2>
        <CartesGuides sauf={guide} />
        <ul>
          <li>
            <a href="/confiance">Accord du client et désinscription : ce qu'il faut respecter</a>
          </li>
          <li>
            <a href="/demo?vue=relances">Voir des relances déjà écrites dans la démo</a>
          </li>
          <li>
            <a href="/tarifs">Comparer les prix des logiciels de relance de devis</a>
          </li>
        </ul>
      </section>
    </Page>
  );
}
