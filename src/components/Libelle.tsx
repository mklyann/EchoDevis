// Un libellé écrit d'un seul tenant : coupé en deux textes, certains lecteurs le recollent (« Tableaude bord »).
// Sur mobile, la feuille de style montre la version courte.
export default function Libelle({ long, court }: { long: string; court: string }) {
  return (
    <span className="libelle" data-court={court}>
      <span>{long}</span>
    </span>
  );
}
