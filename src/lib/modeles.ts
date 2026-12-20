import { Artisan, Brouillon, Devis } from "./types";
import { formatDate } from "./dates";
import { formatEuros } from "./format";

function salutation(devis: Devis) {
  return devis.client.professionnel ? `Bonjour ${devis.client.prenom} ${devis.client.nom},` : `Bonjour ${devis.client.prenom},`;
}

function signature(artisan: Artisan) {
  return ["Bien cordialement,", artisan.signataire, artisan.entreprise, artisan.telephone].join("\n");
}

export function relanceModele(devis: Devis, numero: number, artisan: Artisan): Brouillon {
  const travaux = devis.travaux.charAt(0).toLowerCase() + devis.travaux.slice(1);
  const envoi = formatDate(devis.dateEnvoi);
  const montant = formatEuros(devis.montant);

  const corps: Record<number, { objet: string; lignes: string[] }> = {
    1: {
      objet: `Votre devis ${devis.numero} : ${devis.travaux}`,
      lignes: [
        `Je reviens vers vous au sujet du devis ${devis.numero} envoyé le ${envoi} (${travaux}, ${montant} TTC).`,
        "Avez-vous pu le consulter ? Si un point n'est pas clair ou si vous souhaitez ajuster quelque chose, je peux vous rappeler quand cela vous arrange.",
      ],
    },
    2: {
      objet: `Devis ${devis.numero} : des questions ?`,
      lignes: [
        `Je me permets de vous relancer au sujet du devis ${devis.numero} (${travaux}).`,
        "Si le montant ou le délai vous fait hésiter, dites-le-moi : il est souvent possible de prévoir les travaux en deux temps ou de revoir certains matériaux.",
        "Je peux aussi passer sur place pour en parler.",
      ],
    },
    3: {
      objet: `Devis ${devis.numero} : je clôture votre dossier ?`,
      lignes: [
        `Sans nouvelles de votre part depuis le ${envoi}, je suppose que ce projet n'est plus d'actualité ou a été confié à quelqu'un d'autre.`,
        "Je classerai le devis la semaine prochaine. S'il vous intéresse toujours, une simple réponse à ce message suffit pour bloquer une date d'intervention.",
      ],
    },
  };

  const { objet, lignes } = corps[Math.min(Math.max(numero, 1), 3)];
  return {
    objet,
    texte: [salutation(devis), "", ...lignes.flatMap((l) => [l, ""]), signature(artisan)].join("\n"),
    source: "modele",
  };
}

export function mailto(devis: Devis, brouillon: Pick<Brouillon, "objet" | "texte">) {
  const q = `subject=${encodeURIComponent(brouillon.objet)}&body=${encodeURIComponent(brouillon.texte)}`;
  return `mailto:${encodeURIComponent(devis.client.email)}?${q}`;
}
