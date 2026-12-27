import { ReactNode } from "react";
import Accueil from "./Accueil";
import Agences from "./Agences";
import Guide from "./Guide";
import Guides from "./Guides";
import Fonctionnement from "./Fonctionnement";
import { Cgu, Confiance, Confidentialite, Introuvable, Mentions } from "./Legal";
import Tarifs from "./Tarifs";
import Logo from "./components/Logo";
import { ARTISAN_DEMO } from "./lib/demo";
import { GUIDES, MODIFIE, PUBLIE, filGuides } from "./lib/guides";
import { QUESTIONS } from "./lib/questions";

// Lu à la construction seulement (prerendu.tsx) et par les tests ; le navigateur, lui, passe par routes.ts.
// source : le fichier que le navigateur ouvrira, préchargé par la page. modifie : à changer à la main avec le contenu, pour le sitemap. prive : absente des moteurs de recherche.
export type Page = {
  source: string;
  titre: string;
  description?: string;
  page: ReactNode;
  modifie?: string;
  publie?: string;
  fil?: [chemin: string, nom: string][];
  faq?: [string, string][];
  prive?: boolean;
};

// La démo dépend du navigateur : voici ce qui s'affiche le temps de la charger, et ce que lisent les moteurs de recherche.
const demo = (
  <div className="app">
    <Logo />
    <h1>{`Démo : ${ARTISAN_DEMO.entreprise}`}</h1>
    <p className="muted">
      Données fictives, sans compte. Validez une relance, importez un devis en PDF, consultez le journal : aucun e-mail n'est envoyé.
    </p>
    <p>
      <a href="/fonctionnement">Comprendre le fonctionnement</a> ou <a href="/tarifs">voir les tarifs</a>
    </p>
    <noscript>La démo a besoin de JavaScript, qui est désactivé dans ce navigateur.</noscript>
  </div>
);

export const PAGES: Record<string, Page> = {
  "/": {
    source: "Accueil",
    titre: "Relance de devis pour artisans du bâtiment, ÉchoDevis",
    description: "ÉchoDevis repère vos devis sans réponse et prépare les relances à votre nom. Gratuit pendant le test, puis 19 € HT par mois. Démo sans compte.",
    page: <Accueil />,
    modifie: "2026-12-27",
  },
  "/demo": {
    source: "Demo",
    titre: "Démo de relance de devis, sans compte, ÉchoDevis",
    description: "Essayez la relance de devis sur des clients fictifs : validez un message, importez un PDF, consultez le journal. Aucun compte, aucun e-mail envoyé.",
    page: demo,
    modifie: "2026-12-27",
  },
  "/tarifs": {
    source: "Tarifs",
    titre: "Prix des logiciels de relance de devis comparés, ÉchoDevis",
    description: "Gratuit pendant le test, puis 19 € HT par mois sans engagement. Comparaison avec quatre logiciels de relance de devis, sources et date à l'appui.",
    page: <Tarifs />,
    modifie: "2026-12-27",
    faq: QUESTIONS,
  },
  "/agences": {
    source: "Agences",
    titre: "Relance de devis à revendre, pour les agences, ÉchoDevis",
    description: "Proposez la relance de devis à vos clients artisans, avec leur nom et leur logo, à votre prix. À partir de 15 € HT par client et par mois, pilote gratuit.",
    page: <Agences />,
    modifie: "2026-12-27",
  },
  "/confiance": {
    source: "Legal",
    titre: "Accord du client, désinscription et données, ÉchoDevis",
    description: "Relancer un devis dans les règles : accord du client, lien de désinscription, journal, hébergement en Europe et ce que l'IA reçoit ou non.",
    page: <Confiance />,
    modifie: "2026-12-23",
  },
  "/guides": {
    source: "Guides",
    titre: "Comment relancer un devis : guides par métier, ÉchoDevis",
    description: "Quand relancer un devis, quoi écrire et quand s'arrêter. Règles sur l'accord du client et modèles d'e-mails pour cinq métiers du bâtiment.",
    page: <Guides />,
    modifie: "2026-12-27",
    fil: filGuides(),
  },
  ...Object.fromEntries(
    GUIDES.map((g) => [`/guides/${g.slug}`, { source: "Guide", titre: g.seo[0], description: g.seo[1], page: <Guide guide={g} />, faq: g.faq, publie: PUBLIE, modifie: MODIFIE, fil: filGuides(g) }]),
  ),
  "/fonctionnement": {
    source: "Fonctionnement",
    titre: "Fonctionnement, intégrations et limites, ÉchoDevis",
    description: "Calendrier des relances, intégrations, données et limites actuelles d'ÉchoDevis, y compris ce que l'outil ne fait pas encore.",
    page: <Fonctionnement />,
    modifie: "2026-12-23",
  },
  "/mentions-legales": { source: "Legal", titre: "Mentions légales, ÉchoDevis", description: "Éditeur, hébergement et statut du site ÉchoDevis, projet en phase de test.", page: <Mentions />, modifie: "2026-12-26" },
  "/confidentialite": {
    source: "Legal",
    titre: "Confidentialité, ÉchoDevis",
    description: "Données gardées par ÉchoDevis, prestataires, durée de conservation et droits des artisans et de leurs clients.",
    page: <Confidentialite />,
    modifie: "2026-12-26",
  },
  "/cgu": { source: "Legal", titre: "Conditions d'utilisation, ÉchoDevis", description: "Conditions d'utilisation d'ÉchoDevis pendant la phase de test, et projet pour l'offre payante.", page: <Cgu />, modifie: "2026-12-26" },
  "/app": { source: "Espace", titre: "Mon espace, ÉchoDevis", page: null, prive: true },
  "/demo/desinscription": { source: "DemoDesinscription", titre: "Désinscription", page: null, prive: true },
};

export const INTROUVABLE: Page = { source: "Legal", titre: "Page introuvable, ÉchoDevis", page: <Introuvable />, prive: true };
