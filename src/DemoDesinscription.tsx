import { FormEvent, useEffect, useState } from "react";
import Logo from "./components/Logo";
import { useDevis } from "./useDevis";
import { marqueDemo } from "./lib/demo";
import { corpsArret } from "./lib/marque";
import { ID_SIMULATION } from "./lib/modeles";
import { DEVIS_EXEMPLE } from "./components/Simulation";

// La page que voit le client, avec les données de la démo à la place de la base.
export default function DemoDesinscription() {
  const { devis, desinscrire } = useDevis();
  const [fait, setFait] = useState<"devis" | "tout" | null>(null);
  const id = new URLSearchParams(location.search).get("d") ?? "";
  const vise = id === ID_SIMULATION ? DEVIS_EXEMPLE : devis.find((d) => d.id === id);

  // Le client ne voit que l'entreprise, y compris dans l'onglet.
  useEffect(() => {
    const { nom, logoUrl } = marqueDemo();
    document.title = `Arrêt des relances, ${nom}`;
    document.querySelector<HTMLLinkElement>("link[rel=icon]")!.href = logoUrl!;
  }, []);

  function confirmer(e: FormEvent) {
    e.preventDefault();
    const portee = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement).value === "tout" ? "tout" : "devis";
    desinscrire(id, portee === "tout");
    setFait(portee);
  }

  const html = corpsArret(
    marqueDemo(),
    vise
      ? { etape: fait ?? "confirmer", numero: vise.numero, dejaArrete: vise.desinscrit }
      : { etape: "message", texte: "Ce devis n'est pas dans cette démo. Les devis ajoutés restent dans le navigateur où ils ont été créés." },
  );

  return (
    <>
      <div className="bandeau-demo">
        <Logo surMarine />
        <p>
          Démo : voici la page que voit le client. <a href="/demo">Retour à la démo</a>
        </p>
      </div>
      <div className="sous-bandeau" onSubmit={confirmer} dangerouslySetInnerHTML={{ __html: html }} />
    </>
  );
}
