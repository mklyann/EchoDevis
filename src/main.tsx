import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import Accueil from "./Accueil";
import Demo from "./Demo";
import Espace from "./Espace";
import "./styles.css";

const page = location.pathname.startsWith("/demo") ? <Demo /> : location.pathname.startsWith("/app") ? <Espace /> : <Accueil />;

createRoot(document.getElementById("root")!).render(<StrictMode>{page}</StrictMode>);
