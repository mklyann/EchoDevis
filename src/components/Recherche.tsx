type Props = { valeur: string; onChange: (valeur: string) => void };

export default function Recherche({ valeur, onChange }: Props) {
  return (
    <label className="chercher">
      <span>Rechercher un devis</span>{" "}
      <input type="search" className="recherche" placeholder="Client, numéro ou travaux" value={valeur} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

type SansResultatProps = { quoi: string; recherche: string; onRecherche: (recherche: string) => void; children?: string };

export function SansResultat({ quoi, recherche, onRecherche, children = "Essayez un nom, un numéro de devis ou un mot des travaux." }: SansResultatProps) {
  return (
    <div className="vide" role="status">
      <p>{`${quoi} ne correspond à «\u00a0${recherche.trim()}\u00a0». ${children}`}</p>
      <button className="btn discret" onClick={() => onRecherche("")}>
        Effacer la recherche
      </button>
    </div>
  );
}
