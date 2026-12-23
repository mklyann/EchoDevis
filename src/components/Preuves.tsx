import Icone, { NomIcone } from "./Icone";
import { todayIso } from "../lib/dates";
import { SANS_ACCORD, genererDemo } from "../lib/demo";
import { nomClient } from "../lib/format";
import { ID_SIMULATION, lienDesinscription } from "../lib/modeles";
import { echeances } from "../lib/relances";

const lienDemo = (vue: string, q = "") => `/demo?${new URLSearchParams({ vue, q })}`;
const decalee = echeances(genererDemo(todayIso()), todayIso()).find((e) => e.decalee);

const PREUVES: [string, string, string, string, NomIcone][] = [
  ["Pas d'accord, pas de relance", "Un devis enregistré sans l'accord du client n'est jamais relancé, même s'il vient d'un import.", "Voir un devis sans accord", lienDemo("devis", nomClient({ client: SANS_ACCORD })), "bouclier"],
  ["Le client arrête quand il veut", "Pour ce devis ou pour tous, sur une page au nom de votre entreprise. Il confirme lui-même : un antivirus qui ouvre le lien n'arrête rien.", "Essayer la désinscription", lienDesinscription(ID_SIMULATION), "arret"],
  ["Une relance par jour au plus", "Un client qui a deux devis reçoit la seconde relance le lendemain. La prochaine date est toujours affichée.", "Voir une relance décalée", lienDemo("relances", decalee && nomClient(decalee.devis)), "duree"],
  ["Un journal de chaque envoi", "Manuel ou automatique, envoyé, refusé ou arrêté. Il survit à la suppression d'un devis et s'exporte en CSV.", "Ouvrir le journal", lienDemo("journal"), "journal"],
];

export default function Preuves() {
  return (
    <section id="reputation">
      <h2>Relancer sans risquer sa réputation d'envoi</h2>
      <p>
        Trop de messages non voulus, et vos e-mails finissent en indésirables. Quatre règles limitent ce risque, et vous pouvez les vérifier
        dans la démo. Aucun outil ne peut garantir l'arrivée en boîte de réception.
      </p>
      <dl className="garanties preuves">
        {PREUVES.map(([titre, texte, action, lien, icone]) => (
          <div key={titre}>
            <dt>
              <Icone nom={icone} />
              {titre}
            </dt>
            <dd className="muted">{texte}</dd>
            <dd>
              <a href={lien}>{action}</a>
            </dd>
          </div>
        ))}
      </dl>
      <p>
        <a href="/confiance">Accord, données et IA : comment ça marche</a>
      </p>
    </section>
  );
}
