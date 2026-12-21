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

createRoot(document.getElementById("root")!).render(<StrictMode>{page}</StrictMode>);
