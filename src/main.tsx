import { ReactNode, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import Accueil from "./Accueil";
import Agences from "./Agences";
import Demo from "./Demo";
import DemoDesinscription from "./DemoDesinscription";
import Espace from "./Espace";
import Legal from "./Legal";
import Guides from "./Guides";
import Tarifs from "./Tarifs";
import "./styles.css";

// Toute nouvelle adresse est aussi à ajouter dans vercel.json, sinon elle répond 404.
const PAGES: Record<string, [string, ReactNode]> = {
  "/demo": ["Démo", <Demo />],
  "/demo/desinscription": ["Désinscription", <DemoDesinscription />],
  "/app": ["Mon espace", <Espace />],
  "/fonctionnement": ["Fonctionnement et données", <Legal page="fonctionnement" />],
  "/confiance": ["Confiance", <Legal page="confiance" />],
  "/tarifs": ["Tarifs", <Tarifs />],
  "/guides": ["Guides de relance", <Guides />],
  "/agences": ["Pour les agences", <Agences />],
  "/mentions-legales": ["Mentions légales", <Legal page="mentions" />],
  "/confidentialite": ["Confidentialité", <Legal page="confidentialite" />],
  "/cgu": ["Conditions d'utilisation", <Legal page="cgu" />],
};

const chemin = location.pathname.replace(/\/+$/, "");
const [titre, page] = PAGES[chemin] ?? (chemin ? ["Page introuvable", <Legal page="introuvable" />] : ["", <Accueil />]);
if (titre) document.title = `${titre}, ÉchoDevis`;

createRoot(document.getElementById("root")!).render(<StrictMode>{page}</StrictMode>);
