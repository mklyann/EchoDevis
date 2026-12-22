import { useState } from "react";
import Faq from "./components/Faq";
import Logo from "./components/Logo";
import PiedDePage from "./components/PiedDePage";
import { GUIDES, Guide as Donnees, JOURS } from "./lib/guides";

export default function Guide({ guide }: { guide: Donnees }) {
  const [copie, setCopie] = useState<{ jour: string; ok: boolean } | null>(null);
  const [envoyes, seuls, relances, signes] = guide.exemple;

  async function copier(jour: string, texte: string) {
    const ok = await navigator.clipboard.writeText(texte).then(() => true, () => false);
    setCopie({ jour, ok });
  }

  return (
    <div className="app accueil legal guide">
      <header className="entete">
        <Logo />
        <nav className="actions">
          <a className="btn discret" href="/demo">
            Essayer la démo
          </a>
        </nav>
      </header>
      <article>
        <p className="petit">
          <a href="/guides">Tous les guides de relance</a>
        </p>
        <h1>{guide.titre}</h1>
        <p>{guide.intro}</p>

        <h2>Quand relancer</h2>
        <p>{guide.moment}</p>

        <h2>Trois e-mails à copier</h2>
        <p>
          Comptez les jours à partir de l'envoi du devis, remplacez ce qui est entre crochets, et arrêtez dès que le client répond. Ajoutez une
          phrase pour qu'il puisse vous dire de ne plus lui écrire.
        </p>
        {guide.modeles.map(([objet, texte], i) => (
          <section key={JOURS[i]} className="modele">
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
          </section>
        ))}

        <h2>Ce qui fait hésiter le client</h2>
        <dl>
          {guide.hesitations.map(([question, reponse]) => (
            <div key={question}>
              <dt>{question}</dt>
              <dd>{reponse}</dd>
            </div>
          ))}
        </dl>

        <h2>À éviter</h2>
        <ul>
          {guide.eviter.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>

        <h2>Compter ce que les relances apportent</h2>
        <p>
          Exemple fictif, pour montrer le calcul : sur {envoyes} devis envoyés, {seuls} clients répondent sans relance et {relances} après une
          relance. Cela fait {seuls + relances} réponses sur {envoyes}, soit {Math.round(((seuls + relances) / envoyes) * 100)} %, et {signes}{" "}
          devis signés sur {envoyes}. Gardez toujours les deux nombres à côté du pourcentage : sur si peu de devis, un seul client le fait beaucoup
          changer.
        </p>

        <Faq questions={guide.faq} />

        <h2>Pour aller plus loin</h2>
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
          {GUIDES.filter((g) => g !== guide).map((g) => (
            <li key={g.slug}>
              <a href={`/guides/${g.slug}`}>{g.titre}</a>
            </li>
          ))}
        </ul>
      </article>
      <PiedDePage />
    </div>
  );
}
