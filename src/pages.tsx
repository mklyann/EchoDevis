import { ReactNode, lazy } from "react";
import Accueil from "./Accueil";
import Agences from "./Agences";
import Guide from "./Guide";
import Guides from "./Guides";
import Fonctionnement from "./Fonctionnement";
import Legal, { Confiance, Introuvable } from "./Legal";
import Tarifs, { QUESTIONS } from "./Tarifs";
import { GUIDES } from "./lib/guides";

const Demo = lazy(() => import("./Demo"));
const DemoDesinscription = lazy(() => import("./DemoDesinscription"));
const Espace = lazy(() => import("./Espace"));

// dynamique : la page dépend du navigateur, elle n'est donc pas écrite à l'avance. prive : absente des moteurs de recherche.
type Page = { titre: string; description?: string; page: ReactNode; faq?: [string, string][]; dynamique?: boolean; prive?: boolean };

export const PAGES: Record<string, Page> = {
  "/": {
    titre: "Relance de devis pour artisans du bâtiment, ÉchoDevis",
    description: "ÉchoDevis repère vos devis sans réponse et prépare les relances à votre nom. Gratuit pendant le test, puis 19 € par mois. Démo sans compte.",
    page: <Accueil />,
  },
  "/demo": {
    titre: "Démo de relance de devis, sans compte, ÉchoDevis",
    description: "Essayez la relance de devis sur des clients fictifs : validez un message, importez un PDF, consultez le journal. Aucun compte, aucun e-mail envoyé.",
    page: <Demo />,
    dynamique: true,
  },
  "/tarifs": {
    titre: "Prix des logiciels de relance de devis comparés, ÉchoDevis",
    description: "Gratuit pendant le test, puis 19 € par mois sans engagement. Comparaison avec quatre logiciels de relance de devis, sources et date à l'appui.",
    page: <Tarifs />,
    faq: QUESTIONS,
  },
  "/agences": {
    titre: "Relance de devis à revendre, pour les agences, ÉchoDevis",
    description: "Proposez la relance de devis à vos clients artisans, avec leur nom et leur logo, à votre prix. À partir de 15 € par client et par mois, pilote gratuit.",
    page: <Agences />,
  },
  "/confiance": {
    titre: "Accord du client, désinscription et données, ÉchoDevis",
    description: "Relancer un devis dans les règles : accord du client, lien de désinscription, journal, hébergement en Europe et ce que l'IA reçoit ou non.",
    page: <Confiance />,
  },
  "/guides": {
    titre: "Comment relancer un devis : guides par métier, ÉchoDevis",
    description: "Quand relancer un devis, quoi écrire et quand s'arrêter. Règles sur l'accord du client et modèles d'e-mails pour cinq métiers du bâtiment.",
    page: <Guides />,
  },
  ...Object.fromEntries(
    GUIDES.map((g) => [`/guides/${g.slug}`, { titre: g.seo[0], description: g.seo[1], page: <Guide guide={g} />, faq: g.faq }]),
  ),
  "/fonctionnement": {
    titre: "Fonctionnement, intégrations et limites, ÉchoDevis",
    description: "Calendrier des relances, intégrations, données et limites actuelles d'ÉchoDevis, y compris ce que l'outil ne fait pas encore.",
    page: <Fonctionnement />,
  },
  "/mentions-legales": { titre: "Mentions légales, ÉchoDevis", description: "Éditeur, hébergement et statut du site ÉchoDevis, projet en phase de test.", page: <Legal page="mentions" /> },
  "/confidentialite": {
    titre: "Confidentialité, ÉchoDevis",
    description: "Données gardées par ÉchoDevis, prestataires, durée de conservation et droits des artisans et de leurs clients.",
    page: <Legal page="confidentialite" />,
  },
  "/cgu": { titre: "Conditions d'utilisation, ÉchoDevis", description: "Conditions d'utilisation d'ÉchoDevis pendant la phase de test, et projet pour l'offre payante.", page: <Legal page="cgu" /> },
  "/app": { titre: "Mon espace, ÉchoDevis", page: <Espace />, dynamique: true, prive: true },
  "/demo/desinscription": { titre: "Désinscription", page: <DemoDesinscription />, dynamique: true, prive: true },
};

export const INTROUVABLE: Page = { titre: "Page introuvable, ÉchoDevis", page: <Introuvable />, prive: true };
