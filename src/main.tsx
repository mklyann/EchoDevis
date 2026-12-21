import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import Accueil from "./Accueil";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>{location.pathname.startsWith("/demo") ? <App /> : <Accueil />}</StrictMode>,
);
