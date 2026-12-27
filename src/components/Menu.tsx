import { ReactNode, useEffect, useRef, useState } from "react";

// Se ferme après un choix, un clic ailleurs ou la touche Échap.
export default function Menu({ titre, children }: { titre: string; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const [ouvert, setOuvert] = useState(false);
  const fermer = () => ref.current?.removeAttribute("open");

  useEffect(() => {
    if (!ouvert) return;
    const clic = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && fermer();
    const touche = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      fermer();
      ref.current?.querySelector("summary")?.focus();
    };
    document.addEventListener("click", clic);
    document.addEventListener("keydown", touche);
    return () => {
      document.removeEventListener("click", clic);
      document.removeEventListener("keydown", touche);
    };
  }, [ouvert]);

  return (
    <details ref={ref} className="menu" onToggle={(e) => setOuvert(e.currentTarget.open)}>
      <summary className="btn discret" aria-expanded={ouvert}>{titre}</summary>
      <div onClick={fermer}>{children}</div>
    </details>
  );
}
