import { StrictMode, createElement } from "react";
import { createRoot } from "react-dom/client";
import { ouvrir } from "./routes";
import "./styles.css";

ouvrir(location.pathname).then(({ default: Page }) => createRoot(document.getElementById("root")!).render(createElement(StrictMode, null, createElement(Page))));
