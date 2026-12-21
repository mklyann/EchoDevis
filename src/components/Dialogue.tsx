import { ReactNode, useEffect, useRef } from "react";

export default function Dialogue({ titre, onFermer, children }: { titre: string; onFermer: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!ref.current!.open) ref.current!.showModal();
  }, []);

  return (
    <dialog ref={ref} className="modale" onClose={onFermer} aria-labelledby="titre-dialogue">
      <h2 id="titre-dialogue">{titre}</h2>
      {children}
    </dialog>
  );
}
