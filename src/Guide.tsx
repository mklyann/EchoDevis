import { useState } from "react";
import { ALire } from "./components/Cartes";
import Faq from "./components/Faq";
import CartesGuides from "./components/CartesGuides";
import { NomIcone } from "./components/Icone";
import Page from "./components/Page";
import { formatDate } from "./lib/dates";
import { GUIDES, Guide as Donnees, JOURS, MODIFIE, PUBLIE, filGuides } from "./lib/guides";

// Une ponctuation double ne passe jamais seule à la ligne.
const insecable = (texte: string) => texte.replace(/ ([?!:;»])/g, "\u00a0$1").replace(/« /g, "«\u00a0");
const le = (date: string) => <time dateTime={date}>{`${formatDate(date)} ${date.slice(0, 4)}`}</time>;

export function ouvrirGuide(chemin: string) {
  const guide = GUIDES.find((g) => chemin === `/guides/${g.slug}`);
  return guide && { default: () => <Guide guide={guide} /> };
}

export default function Guide({ guide }: { guide: Donnees }) {
  const [copie, setCopie] = useState<{ jour: string; ok: boolean } | null>(null);
  const [envoyes, seuls, relances, signes] = guide.exemple;

  async function copier(jour: string, texte: string) {
    const ok = await navigator.clipboard.writeText(texte).then(() => true, () => false);
    setCopie({ jour, ok });
  }

  return (
    <Page
      chemin={`/guides/${guide.slug}`}
      fil={filGuides(guide)}
      clair
      surtitre={guide.metier}
      icone={guide.slug as NomIcone}
      titre={guide.titre}
      phrase={guide.intro}
      actions={
        <p className="petit">
          Publié par ÉchoDevis le {le(PUBLIE)}, mis à jour le {le(MODIFIE)}.
        </p>
      }
      visuel={
        <div className="bloc">
          <h2>Quand relancer</h2>
          <p className="encadre">{guide.resume}</p>
          <p>{guide.moment}</p>
        </div>
      }
      sommaire={[
        ...guide.modeles.map(([objet], i): [string, string] => [`modele-${i + 1}`, `${JOURS[i]} : ${objet}`]),
        ["hesitations", "Ce qui fait hésiter le client"],
        ["a-eviter", "À éviter"],
        ["compter", "Compter ce que les relances apportent"],
        ["questions", "Questions fréquentes"],
      ]}
    >
      <section className="pile">
        <h2>Trois e-mails à copier</h2>
        <p>
          Comptez les jours à partir de l'envoi du devis, remplacez ce qui est entre crochets, et arrêtez dès que le client répond. Ajoutez une
          phrase pour qu'il puisse vous dire de ne plus lui écrire.
        </p>
        {guide.modeles.map(([objet, texte], i) => (
          <article key={JOURS[i]} id={`modele-${i + 1}`} className="bloc modele">
            <h3>
              {`${JOURS[i]} : ${objet}`}
            </h3>
            <blockquote>{insecable(texte)}</blockquote>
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
        <h2 id="hesitations">Ce qui fait hésiter le client</h2>
        <dl className="garanties">
          {guide.hesitations.map(([question, reponse]) => (
            <div key={question}>
              <dt>{insecable(question)}</dt>
              <dd>{reponse}</dd>
            </div>
          ))}
        </dl>
        <div className="encadre" id="a-eviter">
          <h2>À éviter</h2>
          <ul>
            {guide.eviter.map((e) => (
              <li key={e}>{insecable(e)}</li>
            ))}
          </ul>
        </div>
      </section>

      <section>
        <h2 id="compter">Compter ce que les relances apportent</h2>
        <p>
          {`Exemple fictif, pour montrer le calcul : sur ${envoyes} devis envoyés, ${seuls} clients répondent sans relance et ${relances} après une
          relance. Cela fait ${seuls + relances} réponses sur ${envoyes}, soit ${Math.round(((seuls + relances) / envoyes) * 100)}\u00a0%, et ${signes}
          devis signés sur ${envoyes}.`}
        </p>
      </section>

      <Faq questions={guide.faq} />

      <section>
        <h2>Les guides des autres métiers</h2>
        <CartesGuides sauf={guide} />
      </section>

      <ALire liens={["/confiance", "/demo", "/tarifs"]} />
    </Page>
  );
}
