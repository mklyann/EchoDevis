import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import Accueil from "./Accueil";
import Demo from "./Demo";
import DemoDesinscription from "./DemoDesinscription";
import Espace from "./Espace";
import Legal from "./Legal";
import "./styles.css";

const chemin = location.pathname;
const page = chemin.startsWith("/demo/desinscription") ? (
  <DemoDesinscription />
) : chemin.startsWith("/demo") ? (
  <Demo />
) : chemin.startsWith("/app") ? (
  <Espace />
) : chemin.startsWith("/mentions-legales") ? (
  <Legal page="mentions" />
) : chemin.startsWith("/confidentialite") ? (
  <Legal page="confidentialite" />
) : chemin.startsWith("/fonctionnement") ? (
  <Legal page="fonctionnement" />
) : (
  <Accueil />
);

const TITRES: Record<string, string> = {
  "/demo/desinscription": "Désinscription",
  "/demo": "Démo",
  "/app": "Mon espace",
  "/mentions-legales": "Mentions légales",
  "/confidentialite": "Confidentialité",
  "/fonctionnement": "Fonctionnement et données",
};
const titre = Object.keys(TITRES).find((c) => chemin.startsWith(c));
if (titre) document.title = `${TITRES[titre]}, ÉchoDevis`;

createRoot(document.getElementById("root")!).render(<StrictMode>{page}</StrictMode>);
