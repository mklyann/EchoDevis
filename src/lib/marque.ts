// Ce que voit le client de l'artisan, aux couleurs de l'entreprise : l'e-mail de relance et la page de désinscription.
export type Marque = { nom: string; couleur: string; logoUrl?: string | null };

// Devis fictif de l'e-mail de test envoyé depuis les réglages.
export const NUMERO_TEST = "D-0000 (exemple)";

const ENTITES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const echapper = (s: string) => s.replace(/[&<>"']/g, (c) => ENTITES[c]);

const couleurSure = (c: string) => (/^#[0-9a-f]{6}$/i.test(c) ? c : "#0b1b3a");

// Texte noir sur une couleur claire, blanc sur une couleur foncée.
export function texteSur(couleur: string) {
  const [r, v, b] = [1, 3, 5].map((i) => {
    const c = parseInt(couleur.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * v + 0.0722 * b > 0.179 ? "#111111" : "#ffffff";
}

function entete({ nom, logoUrl }: Marque) {
  const logo = logoUrl && /^(https?:\/\/|data:image\/)/i.test(logoUrl) ? `<img src="${echapper(logoUrl)}" alt="" height="44" style="display:block;height:44px;margin-bottom:10px">` : "";
  return `${logo}<strong style="font-size:18px">${echapper(nom)}</strong>`;
}

export function courrielHtml(marque: Marque, texte: string, lien: string) {
  // La ligne qui porte l'adresse en toutes lettres devient un lien court.
  const corps = texte
    .split("\n")
    .map((l) => (l.endsWith(lien) ? `<a href="${echapper(lien)}" style="color:#555555">Se désinscrire</a>` : echapper(l)))
    .join("<br>");
  return `<!doctype html>
<html lang="fr">
<body style="margin:0;padding:20px;background:#f3f3f3;color:#1c1c1c;font:16px/1.5 Arial,sans-serif">
<div style="max-width:560px;margin:0 auto;background:#ffffff;border-top:8px solid ${couleurSure(marque.couleur)};padding:24px">
${entete(marque)}
<p style="margin:24px 0 0">${corps}</p>
</div>
</body>
</html>`;
}

export type EtapeArret = { etape: "confirmer" | "devis" | "tout"; numero: string; dejaArrete?: boolean } | { etape: "message"; texte: string };

function contenuArret(marque: Marque, e: EtapeArret) {
  const nom = echapper(marque.nom);
  if (e.etape === "message") return `<p>${echapper(e.texte)}</p>`;
  const numero = echapper(e.numero);
  if (e.etape === "devis") return `<h1>Relances arrêtées pour ce devis</h1><p>Vous ne recevrez plus de relance au sujet du devis ${numero}. Vos autres devis chez ${nom} ne sont pas concernés.</p>`;
  if (e.etape === "tout") return `<h1>Toutes les relances sont arrêtées</h1><p>Vous ne recevrez plus aucune relance de ${nom}, pour le devis ${numero} comme pour tous vos autres devis.</p>`;
  const un = e.dejaArrete ? "" : `<button class="principal" name="portee" value="devis">Confirmer l'arrêt pour ce devis</button>`;
  return `<h1>${e.dejaArrete ? "Relances déjà arrêtées pour ce devis" : "Confirmer l'arrêt des relances pour ce devis"}</h1>
<p>Devis ${numero} de ${nom}.${e.dejaArrete ? "" : " Rien n'est arrêté tant que vous n'avez pas confirmé."}</p>
<form method="post">${un}<button name="portee" value="tout">Arrêter toutes les relances de ${nom}</button></form>`;
}

export function corpsArret(marque: Marque, etape: EtapeArret) {
  const couleur = couleurSure(marque.couleur);
  return `<style>
.arret { min-height: 100vh; box-sizing: border-box; border-top: 8px solid ${couleur}; background: #ffffff; color: #1c1c1c; font: 17px/1.5 system-ui, sans-serif; padding: 32px 20px; }
.arret > div { max-width: 34em; margin: 0 auto; }
.arret h1 { font: 700 26px/1.25 system-ui, sans-serif; margin: 32px 0 10px; }
.arret p { margin: 0 0 24px; }
.arret form { display: grid; gap: 12px; justify-items: start; }
.arret button { font: inherit; min-height: 48px; padding: 10px 18px; border: 1px solid #767676; border-radius: 6px; background: #ffffff; color: #1c1c1c; text-align: left; cursor: pointer; }
.arret button.principal { background: ${couleur}; border-color: ${couleur}; color: ${texteSur(couleur)}; font-weight: 600; }
.arret button:focus-visible { outline: 3px solid #1c1c1c; outline-offset: 2px; }
</style>
<main class="arret"><div>${marque.nom ? entete(marque) : ""}${contenuArret(marque, etape)}</div></main>`;
}

export const pageArret = (marque: Marque, etape: EtapeArret) => `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Arrêt des relances${marque.nom && `, ${echapper(marque.nom)}`}</title>
</head>
<body style="margin:0">
${corpsArret(marque, etape)}
</body>
</html>`;
