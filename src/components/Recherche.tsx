type Props = { valeur: string; onChange: (valeur: string) => void };

export default function Recherche({ valeur, onChange }: Props) {
  return (
    <input
      type="search"
      className="recherche"
      aria-label="Rechercher un devis"
      placeholder="Client, numéro ou travaux"
      value={valeur}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
