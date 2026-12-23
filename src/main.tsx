import { StrictMode, createElement } from "react";
import { createRoot } from "react-dom/client";
import { ouvrir } from "./routes";
import "./styles.css";

ouvrir(location.pathname)
  .then(({ default: Page }) => {
    createRoot(document.getElementById("root")!).render(createElement(StrictMode, null, createElement(Page)));
    sessionStorage.removeItem("recharge");
  })
  // Pendant une mise en ligne, le fichier d'une page peut avoir changé de nom : on recharge, une seule fois.
  .catch(() => {
    if (sessionStorage.getItem("recharge")) return;
    sessionStorage.setItem("recharge", "1");
    location.reload();
  });
