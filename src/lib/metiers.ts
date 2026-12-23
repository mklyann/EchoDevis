// À part des textes complets : le pied de page et les cartes n'ont besoin que de ces lignes.
export type Metier = { slug: string; metier: string; titre: string; resume: string };

export const METIERS: Metier[] = [
  {
    slug: "plombier-chauffagiste",
    metier: "Plombier, chauffagiste",
    titre: "Relancer un devis de plomberie ou de chauffage",
    resume: "Distinguer la panne du projet, et répondre aux questions sur la marque ou la capacité.",
  },
  {
    slug: "electricien",
    metier: "Électricien",
    titre: "Relancer un devis d'électricité",
    resume: "Expliquer un devis technique et distinguer le nécessaire de ce qui peut attendre.",
  },
  {
    slug: "peintre",
    metier: "Peintre",
    titre: "Relancer un devis de peinture",
    resume: "Poser une question facile, sur les teintes ou le nombre de pièces.",
  },
  {
    slug: "menuisier",
    metier: "Menuisier",
    titre: "Relancer un devis de menuiserie",
    resume: "Rappeler le délai de fabrication, sans l'exagérer.",
  },
  {
    slug: "couvreur",
    metier: "Couvreur",
    titre: "Relancer un devis de toiture",
    resume: "Rassurer un client qui compare et qui se méfie du démarchage.",
  },
];
