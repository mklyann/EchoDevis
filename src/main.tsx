import { StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { INTROUVABLE, PAGES } from "./pages";
import "./styles.css";

const { titre, page } = PAGES[location.pathname.replace(/\/+$/, "") || "/"] ?? INTROUVABLE;
document.title = titre;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Suspense>{page}</Suspense>
  </StrictMode>,
);
