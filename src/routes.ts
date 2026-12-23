import { ComponentType } from "react";

type Module = { default: ComponentType };

// Un fichier par page : le navigateur ne télécharge que celle qu'il ouvre. Titres et descriptions sont déjà dans le HTML, écrits depuis pages.tsx.
export const ROUTES: Record<string, () => Promise<Module>> = {
  "/": () => import("./Accueil"),
  "/demo": () => import("./Demo"),
  "/demo/desinscription": () => import("./DemoDesinscription"),
  "/app": () => import("./Espace"),
  "/tarifs": () => import("./Tarifs"),
  "/agences": () => import("./Agences"),
  "/fonctionnement": () => import("./Fonctionnement"),
  "/confiance": () => import("./Legal").then((m) => ({ default: m.Confiance })),
  "/mentions-legales": () => import("./Legal").then((m) => ({ default: m.Mentions })),
  "/confidentialite": () => import("./Legal").then((m) => ({ default: m.Confidentialite })),
  "/cgu": () => import("./Legal").then((m) => ({ default: m.Cgu })),
  "/guides": () => import("./Guides"),
};

const introuvable = () => import("./Legal").then((m) => ({ default: m.Introuvable }));

export function ouvrir(adresse: string): Promise<Module> {
  const chemin = adresse.replace(/\/+$/, "") || "/";
  if (chemin.startsWith("/guides/")) return import("./Guide").then((m) => m.ouvrirGuide(chemin) ?? introuvable());
  return (ROUTES[chemin] ?? introuvable)();
}
