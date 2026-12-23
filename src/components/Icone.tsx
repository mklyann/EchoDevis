// Traits bleu nuit (ou la couleur du texte), une touche dorée. Dessinées sur une grille de 24.
const TRACES = {
  depot: ["M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8zM14 3v5h5", "M12 18v-6M9.5 14.5 12 12l2.5 2.5"],
  lecture: ["M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8zM14 3v5h5", "M8.5 12h7M8.5 16h4"],
  courrier: ["M3 6h18v13H3z", "m3 7 9 7 9-7"],
  reponse: ["M4 5h16v11h-9l-4 4v-4H4z", "m9 10.5 2 2 4-4"],
  signature: ["M4 20h16M5 15l9.5-9.5 3 3L8 18H5z", "m13 7 3 3"],
  cadenas: ["M5 11h14v10H5zM8 11V7.5a4 4 0 0 1 8 0V11", "M12 15v2.5"],
  bouclier: ["M12 3 5 6v5.5c0 4.5 3 7.8 7 9.5 4-1.7 7-5 7-9.5V6z", "m9 12 2.2 2.2L15.5 10"],
  arret: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", "M8 12h8"],
  journal: ["M6 3h13v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z", "M9 8h6M9 12h6M9 16h3"],
  donnees: ["M5 6v12c0 1.7 3 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3 3 7 3s7-1.3 7-3", "M12 3c4 0 7 1.3 7 3s-3 3-7 3-7-1.3-7-3 3-3 7-3z"],
  ia: ["M12 4l1.8 5.2L19 11l-5.2 1.8L12 18l-1.8-5.2L5 11l5.2-1.8z", "M19 16v4M17 18h4"],
  limite: ["M12 4 2.5 20h19z", "M12 10v4.5M12 17v.5"],
  scan: ["M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4", "M7 12h10"],
  branche: ["M9 3v5M15 3v5M6 8h12v4a6 6 0 0 1-12 0z", "M12 18v3"],
  duree: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", "M12 7v5l3.5 2"],
  agence: ["M4 21V5l8-2v18M12 9h8v12M2.5 21h19", "M7 8h2M7 12h2M7 16h2M15 13h2M15 17h2"],
  prix: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", "M15.5 8.5a4.5 4.5 0 1 0 0 7M7 11h6M7 13.5h5"],
  personne: ["M4.5 21a7.5 7.5 0 0 1 15 0", "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"],
  "plombier-chauffagiste": ["M3 9h9a5 5 0 0 1 5 5v1h-5v-1H3zM8 9V5M5 5h6", "M14.5 18c1 1.4 1.5 2 1.5 2.7a1.5 1.5 0 0 1-3 0c0-.7.5-1.3 1.5-2.7z"],
  electricien: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", "M13 6.5 8.5 13H12l-1 4.5 4.5-6.5H12z"],
  peintre: ["M4 4h13v5H4zM17 6.5h3V12h-8v3", "M10.5 15h3v6h-3z"],
  menuisier: ["M4 3h16v18H4z", "M12 3v18M4 12h16"],
  couvreur: ["M5 11v10h14V11", "M2.5 12.5 12 4l9.5 8.5"],
};
export type NomIcone = keyof typeof TRACES;

export default function Icone({ nom }: { nom: NomIcone }) {
  const [trait, touche] = TRACES[nom];
  return (
    <svg className="icone" viewBox="0 0 24 24" width="28" height="28" fill="none" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={trait} stroke="currentColor" />
      <path d={touche} stroke="var(--touche, #b9862f)" />
    </svg>
  );
}
