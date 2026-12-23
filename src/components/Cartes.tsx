import Icone, { NomIcone } from "./Icone";

export type Carte = { lien: string; titre: string; texte: string; icone: NomIcone };

// Toute la carte se touche, le lien porte le titre.
export default function Cartes({ cartes }: { cartes: Carte[] }) {
  return (
    <ul className="cartes liens">
      {cartes.map(({ lien, titre, texte, icone }) => (
        <li key={lien} className="bloc">
          <Icone nom={icone} />
          <h3>
            <a href={lien}>
              <span>{titre}</span>
              <span className="fleche" aria-hidden="true">
                {"\u00a0→"}
              </span>
            </a>
          </h3>
          <p className="muted">{texte}</p>
        </li>
      ))}
    </ul>
  );
}

const RUBRIQUES: Record<string, Omit<Carte, "lien">> = {
  "/fonctionnement": { titre: "Le parcours d'un devis, étape par étape", texte: "Calendrier des relances, intégrations, données et limites actuelles.", icone: "courrier" },
  "/tarifs": { titre: "Comparer les prix des logiciels de relance", texte: "Les tarifs pour un artisan et pour une agence, face à quatre autres logiciels.", icone: "prix" },
  "/guides": { titre: "Des e-mails de relance à copier, par métier", texte: "Trois modèles par métier, les hésitations des clients et les erreurs à éviter.", icone: "journal" },
  "/agences": { titre: "La relance de devis à revendre, pour les agences", texte: "Gérez les relances de vos clients artisans depuis un seul espace, à votre prix.", icone: "agence" },
  "/confiance": { titre: "Accord du client et désinscription", texte: "Ce qu'il faut respecter avant d'écrire à un client, et ce qu'ÉchoDevis garde.", icone: "bouclier" },
  "/demo": { titre: "Essayer la démo", texte: "Données fictives, sans compte. Aucun e-mail n'est envoyé.", icone: "lecture" },
};

export function ALire({ titre = "À lire aussi", liens }: { titre?: string; liens: string[] }) {
  return (
    <section>
      <h2>{titre}</h2>
      <Cartes cartes={liens.map((lien) => ({ lien, ...RUBRIQUES[lien] }))} />
    </section>
  );
}
