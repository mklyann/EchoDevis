import { Artisan, Brouillon, Devis } from "./types.js";
import { formatDate } from "./dates.js";
import { formatEuros, nomPropre, prenomPropre } from "./format.js";
import { SITE } from "./site.js";

function signature(artisan: Artisan) {
  return ["Bien cordialement,", nomPropre(artisan.signataire), artisan.entreprise, artisan.telephone].join("\n");
}

// L'identifiant du devis est un UUID aléatoire : impossible à deviner, il sert de jeton au lien.
// Les devis de la démo n'existent que dans le navigateur : leur lien reste sur l'adresse ouverte, pour agir sur ces données-là.
const origine = () => (typeof location !== "undefined" ? location.origin : SITE);
export const ID_SIMULATION = "demo-simulation";
export const estDemo = (devisId: string) => devisId.startsWith("demo-");
export const lienDesinscription = (devisId: string) =>
  estDemo(devisId) ? `${origine()}/demo/desinscription?d=${devisId}` : `${SITE}/api/desinscription?d=${devisId}`;
export const desinscription = (devisId: string) => `Ne plus recevoir de relance pour ce devis : ${lienDesinscription(devisId)}`;

const SIGNER = "Lire et signer votre devis en ligne : ";
export const lienSignature = (devisId: string) => `${SITE}/api/signature?d=${devisId}`;

export const sansLiens = (texte: string, id: string) =>
  texte.split("\n").filter((l) => !l.includes(`desinscription?d=${id}`) && !l.includes(`signature?d=${id}`)).join("\n").trimEnd();

// Les liens sont à nous : on retire ceux du message, modifiés ou non, puis on remet les bons à la fin.
export function avecLiens(texte: string, devis: Pick<Devis, "id" | "signable">) {
  const signer = devis.signable ? [`${SIGNER}${lienSignature(devis.id)}`, ""] : [];
  return [sansLiens(texte, devis.id), "", ...signer, desinscription(devis.id)].join("\n");
}

export function relanceModele(devis: Devis, numero: number, artisan: Artisan): Brouillon {
  // « VMC » reste en capitales.
  const travaux = devis.travaux.replace(/^\p{Lu}(?!\p{Lu})/u, (l) => l.toLowerCase());
  const envoi = formatDate(devis.dateEnvoi);
  const montant = formatEuros(devis.montant);

  const corps = [
    {
      objet: `Votre devis ${devis.numero} : ${devis.travaux}`,
      lignes: [
        `Je reviens vers vous au sujet du devis ${devis.numero} envoyé le ${envoi} (${travaux}, ${montant} TTC).`,
        "Avez-vous pu le consulter ? Si un point n'est pas clair ou si vous souhaitez ajuster quelque chose, je peux vous rappeler quand cela vous arrange.",
      ],
    },
    {
      objet: `Devis ${devis.numero} : des questions ?`,
      lignes: [
        `Je me permets de vous relancer au sujet du devis ${devis.numero} (${travaux}).`,
        "Si le montant ou le délai vous fait hésiter, dites-le-moi : il est souvent possible de prévoir les travaux en deux temps ou de revoir certains matériaux.",
        "Je peux aussi passer sur place pour en parler.",
      ],
    },
    {
      objet: `Devis ${devis.numero} : je clôture votre dossier ?`,
      lignes: [
        `Sans nouvelles de votre part depuis le ${envoi}, je suppose que ce projet n'est plus d'actualité ou a été confié à quelqu'un d'autre.`,
        "Je classerai le devis la semaine prochaine. S'il vous intéresse toujours, une simple réponse à ce message suffit pour bloquer une date d'intervention.",
      ],
    },
  ];

  const { objet, lignes } = corps[Math.min(Math.max(numero, 1), 3) - 1];
  return {
    objet,
    texte: avecLiens([`Bonjour${devis.client.prenom && ` ${prenomPropre(devis.client.prenom)}`},`, "", ...lignes.flatMap((l) => [l, ""]), signature(artisan)].join("\n"), devis),
    source: "modele",
  };
}

export function mailto(devis: Devis, brouillon: Pick<Brouillon, "objet" | "texte">) {
  const q = `subject=${encodeURIComponent(brouillon.objet)}&body=${encodeURIComponent(brouillon.texte)}`;
  return `mailto:${encodeURIComponent(devis.client.email)}?${q}`;
}
