import { useEffect, useState } from "react";

export type Entrees = [ancre: string, titre: string][];

// En haut de la page sur mobile, dans une colonne qui suit la lecture sur ordinateur.
export default function Sommaire({ entrees }: { entrees: Entrees }) {
  const [actif, setActif] = useState<string>();

  useEffect(() => {
    const suivre = () => {
      const lus = entrees.filter(([ancre]) => document.getElementById(ancre)!.getBoundingClientRect().top < innerHeight * 0.35);
      setActif(lus[lus.length - 1]?.[0]);
    };
    suivre();
    addEventListener("scroll", suivre, { passive: true });
    return () => removeEventListener("scroll", suivre);
  }, [entrees]);

  return (
    <nav className="sommaire" aria-labelledby="sommaire">
      <div className="bloc">
        <p id="sommaire">Sur cette page</p>
        <ol>
          {entrees.map(([ancre, titre]) => (
            <li key={ancre}>
              <a href={`#${ancre}`} aria-current={actif === ancre ? "location" : undefined}>
                <span>{titre}</span>
              </a>
            </li>
          ))}
        </ol>
      </div>
    </nav>
  );
}
