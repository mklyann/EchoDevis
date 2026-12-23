// Ce que voit le client de l'artisan, aux couleurs de l'entreprise : l'e-mail de relance et la page de désinscription.
export type Marque = { nom: string; couleur: string; logoUrl?: string | null };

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

export function entete({ nom, logoUrl }: Marque) {
  const logo = logoUrl && /^(https?:\/\/|data:image\/)/i.test(logoUrl) ? `<img src="${echapper(logoUrl)}" alt="" height="44" style="display:block;height:44px;margin-bottom:10px">` : "";
  return `${logo}<strong style="font-size:18px">${echapper(nom)}</strong>`;
}

export function courrielHtml(marque: Marque, texte: string, lien: string, signer?: string) {
  const couleur = couleurSure(marque.couleur);
  // La ligne qui porte l'adresse en toutes lettres devient un lien court.
  const corps = texte
    .split("\n")
    .map((l) => {
      if (l.endsWith(lien)) return `<a href="${echapper(lien)}" style="display:inline-block;padding:10px 0;color:#555555">Se désinscrire</a>`;
      if (signer && l.endsWith(signer)) return `<a href="${echapper(signer)}" style="display:inline-block;padding:14px 18px;border-radius:6px;background:${couleur};color:${texteSur(couleur)};font-weight:bold;text-decoration:none">Lire et signer le devis</a>`;
      return echapper(l);
    })
    .join("<br>");
  return `<!doctype html>
<html lang="fr">
<body style="margin:0;padding:12px;background:#f3f3f3;color:#1c1c1c;font:16px/1.5 Arial,sans-serif">
<div style="max-width:560px;margin:0 auto;background:#ffffff;border-top:8px solid ${couleur};padding:24px">
${entete(marque)}
<p style="margin:24px 0 0">${corps}</p>
</div>
</body>
</html>`;
}

export type EtapeArret = { etape: "confirmer" | "devis" | "tout"; numero: string; dejaArrete?: boolean } | { etape: "message"; texte: string } | { etape: "invalide" };

function contenuArret(marque: Marque, e: EtapeArret) {
  const nom = echapper(marque.nom);
  if (e.etape === "message") return `${PICTO.erreur}<p>${echapper(e.texte)}</p>`;
  if (e.etape === "invalide")
    return `${PICTO.erreur}<h1>Ce lien n'est pas valide</h1><p>Il est peut-être incomplet : certaines messageries coupent les adresses longues. Rien n'a été modifié.</p>
<p>Rouvrez l'e-mail et utilisez le lien « Se désinscrire ». S'il ne fonctionne toujours pas, répondez à cet e-mail pour demander l'arrêt : votre réponse arrive directement à l'entreprise.</p>`;
  const numero = echapper(e.numero);
  if (e.etape === "devis") return `${PICTO.fait}<h1>Relances arrêtées pour ce devis</h1><p>Vous ne recevrez plus de relance au sujet du devis ${numero}. Vos autres devis chez ${nom} ne sont pas concernés.</p>`;
  if (e.etape === "tout") return `${PICTO.fait}<h1>Toutes les relances sont arrêtées</h1><p>Vous ne recevrez plus aucune relance de ${nom}, pour le devis ${numero} comme pour tous vos autres devis.</p>`;
  const un = e.dejaArrete ? "" : `<button class="principal" name="portee" value="devis">Confirmer l'arrêt pour ce devis</button>`;
  return `${PICTO.arret}<h1>${e.dejaArrete ? "Relances déjà arrêtées pour ce devis" : "Confirmer l'arrêt des relances pour ce devis"}</h1>
<p>Devis ${numero} de ${nom}.${e.dejaArrete ? "" : " Rien n'est arrêté tant que vous n'avez pas confirmé."}</p>
<form method="post">${un}<button name="portee" value="tout">Arrêter toutes les relances de ${nom}</button></form>`;
}

export const corpsArret = (marque: Marque, etape: EtapeArret) => corpsClient(marque, contenuArret(marque, etape));

// Une page sans entreprise connue (lien coupé) est la nôtre ; les autres ne portent que la marque de l'artisan.
const NOTRE_MARQUE = `<img src="/icone.png" alt="" width="44" height="44" style="display:block;border-radius:10px;margin-bottom:10px"><strong style="font-size:18px">ÉchoDevis</strong>`;

const pictogramme = (trace: string) =>
  `<svg class="picto" viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="${trace}"/></svg>`;
const PICTO = { arret: pictogramme("M8 12h8"), fait: pictogramme("m8.5 12.3 2.4 2.4 4.8-5"), erreur: pictogramme("M12 7.5v5.5M12 16.3v.1") };

function corpsClient(marque: Marque, contenu: string) {
  const couleur = couleurSure(marque.couleur);
  return `<style>
.arret { min-height: 100vh; box-sizing: border-box; display: grid; grid-template-rows: 1fr auto; gap: 20px; background: #f7efe2; color: #1c1c1c; font: 17px/1.5 system-ui, sans-serif; padding: 24px 16px 20px; }
.arret > div { width: 100%; max-width: 36em; box-sizing: border-box; margin: auto; overflow: hidden; background: #ffffff; border: 1px solid #e6dbc7; border-top: 8px solid ${couleur}; border-radius: 22px; box-shadow: 0 24px 50px -30px rgba(11, 27, 58, .45); }
.arret .marque { padding: 20px 24px; background: ${couleur}1a; }
.arret .contenu { padding: 24px 24px 4px; }
.arret .bas { margin: 0; text-align: center; font-size: 15px; color: #555555; }
.arret .picto { display: block; margin-bottom: 14px; }
.arret h1 { font: 700 26px/1.25 system-ui, sans-serif; margin: 0 0 10px; }
.arret a { color: inherit; padding-block: 12px; }
.arret p { margin: 0 0 20px; }
.arret form { display: grid; gap: 16px; justify-items: start; margin-bottom: 20px; }
.arret button { font: inherit; min-height: 48px; padding: 10px 18px; border: 1px solid #767676; border-radius: 12px; background: #ffffff; color: #1c1c1c; text-align: left; cursor: pointer; }
.arret button.principal { background: ${couleur}; border-color: ${couleur}; color: ${texteSur(couleur)}; font-weight: 600; }
.arret button.signer { width: 100%; min-height: 58px; font-size: 19px; text-align: center; box-shadow: 0 12px 24px -14px rgba(11, 27, 58, .6); }
.arret label { display: grid; gap: 6px; width: 100%; box-sizing: border-box; }
.arret label.coche { display: flex; gap: 12px; align-items: center; margin-top: 14px; padding: 26px 16px 16px; border: 1px solid #767676; border-radius: 16px; cursor: pointer; }
.arret input { font: inherit; }
.arret input[type="text"] { min-height: 48px; box-sizing: border-box; width: 100%; padding: 8px 12px; border: 1px solid #767676; border-radius: 12px; }
.arret input[type="checkbox"] { width: 30px; height: 30px; margin: 0; flex: none; }
.arret .etapes { counter-reset: etape; }
.arret .etape { position: relative; counter-increment: etape; }
.arret .etape::before { content: counter(etape); flex: none; display: grid; place-items: center; width: 30px; height: 30px; border-radius: 50%; background: #d1a557; color: #0b1b3a; font-weight: 700; }
.arret div.etape { padding-top: 15px; }
.arret div.etape::before, .arret label.coche::before { position: absolute; left: 18px; top: 0; }
.arret label.coche::before { top: -15px; }
.arret div.etape dl { padding-top: 26px; }
.arret label.etape { grid-template-columns: 30px 1fr; align-items: center; column-gap: 12px; }
.arret label.etape input[type="text"] { grid-column: 1 / -1; }
.arret dl { margin: 0 0 16px; padding: 16px 18px 4px; background: #fbf5ea; border: 1px solid #e6dbc7; border-radius: 16px; }
.arret dt { color: #555555; font-size: 15px; }
.arret dd { margin: 0 0 12px; font-weight: 600; }
.arret dd:last-child { word-spacing: .12em; }
.arret .avertissement { border: 2px solid #8a4b00; border-radius: 12px; padding: 12px 14px; }
.arret .empreinte { overflow-wrap: anywhere; }
.arret dd.empreinte { font-size: 15px; font-weight: 400; }
.arret .petit { font-size: 15px; color: #444444; }
@media (max-width: 600px) {
  .arret { padding: 10px 8px 16px; }
  .arret .marque { padding: 16px; }
  .arret .contenu { padding: 20px 16px 4px; }
  .arret .petit, .arret dt, .arret dd.empreinte, .arret .bas { font-size: 16px; }
}
.arret button:focus-visible, .arret input:focus-visible, .arret a:focus-visible { outline: 3px solid #1c1c1c; outline-offset: 2px; }
</style>
<main class="arret"><div><div class="marque">${marque.nom ? entete(marque) : NOTRE_MARQUE}</div><div class="contenu">${contenu}</div></div><p class="bas">${marque.nom ? echapper(marque.nom) : "ÉchoDevis"}</p></main>`;
}

export const pageArret = (marque: Marque, etape: EtapeArret) => pageClient(marque, "Arrêt des relances", contenuArret(marque, etape));

export type EtapeSignature =
  | { etape: "signer"; numero: string; travaux: string; montant: string; lienPdf: string; empreinte: string; test: boolean; erreur?: string }
  | { etape: "signe"; numero: string; signataire: string; signeLe: string; lienPdf: string; empreinte: string; test: boolean; copie?: string }
  | { etape: "message"; texte: string };

const ESSAI = `<p class="avertissement"><strong>Page d'essai.</strong> Cette signature sert à tester le service. Elle n'engage personne.</p>`;

function contenuSignature(marque: Marque, e: EtapeSignature) {
  if (e.etape === "message") return `${PICTO.erreur}<p>${echapper(e.texte)}</p>`;
  const nom = echapper(marque.nom);
  const pdf = (texte: string) => `<p><a href="${echapper(e.lienPdf)}" target="_blank" rel="noreferrer">${texte}</a></p>`;
  if (e.etape === "signe")
    return `${PICTO.fait}<h1>Devis signé</h1>${e.test ? ESSAI : ""}<p>Le devis ${echapper(e.numero)} de ${nom} a été signé en ligne.</p>
<dl><dt>Bon pour accord, signé par</dt><dd>${echapper(e.signataire)}</dd><dt>Date et heure</dt><dd>${echapper(e.signeLe)}</dd><dt>Empreinte SHA-256 du PDF d'origine</dt><dd class="empreinte">${echapper(e.empreinte)}</dd></dl>
${e.copie ? `<p>${echapper(e.copie)}</p>` : ""}${pdf("Voir le devis signé (PDF)")}<p class="petit"><a href="${echapper(e.lienPdf)}&amp;original=1" target="_blank" rel="noreferrer">PDF d'origine</a>, celui dont l'empreinte a été enregistrée.</p><p>Pour toute question, répondez à l'e-mail de ${nom}.</p>`;
  return `<h1>Lire et signer votre devis</h1>${e.test ? ESSAI : ""}
<p>${nom} vous a relancé au sujet du devis ci-dessous. Lisez-le en entier, puis signez-le s'il vous convient.</p>
<div class="etapes"><div class="etape"><dl><dt>Devis</dt><dd>${echapper(e.numero)}, ${nom}</dd><dt>Travaux</dt><dd>${echapper(e.travaux)}</dd><dt>Montant TTC</dt><dd>${echapper(e.montant)}</dd></dl>
${pdf("Lire le devis complet (PDF)")}</div>
${e.erreur ? `<p class="avertissement" role="alert">${echapper(e.erreur)}</p>` : ""}
<form method="post">
<input type="hidden" name="empreinte" value="${echapper(e.empreinte)}">
<label class="etape">Vos prénom et nom<input type="text" name="signataire" required maxlength="100" autocomplete="name"></label>
<label class="coche etape"><input type="checkbox" name="accord" value="oui" required><span>J'ai lu le devis complet, je l'accepte. Bon pour accord.</span></label>
<p class="petit">Écrire votre nom et cocher la case suffit pour signer : aucun tracé à la main n'est demandé. La date et l'heure s'ajoutent au moment où vous signez.</p>
<button class="principal signer">Signer le devis</button>
</form></div>
<p class="petit empreinte" style="margin-top:24px">Empreinte SHA-256 du PDF que vous signez : ${echapper(e.empreinte)}</p>
<p class="petit">Il s'agit d'une signature électronique simple. Votre nom, votre adresse e-mail, la date, votre adresse IP et l'empreinte du PDF sont enregistrés comme preuve et transmis à ${nom}.</p>
<p class="petit">Si vous êtes un particulier et signez à distance, vous avez en principe 14 jours pour changer d'avis, sauf exceptions. Les conditions doivent figurer dans le devis. En cas de doute, demandez-les à ${nom} avant de signer.</p>`;
}

export const pageSignature = (marque: Marque, etape: EtapeSignature) => pageClient(marque, "Signature du devis", contenuSignature(marque, etape));

const pageClient = (marque: Marque, titre: string, contenu: string) => `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="format-detection" content="telephone=no, date=no, address=no, email=no">
<meta name="robots" content="noindex">
<title>${titre}${marque.nom && `, ${echapper(marque.nom)}`}</title>
</head>
<body style="margin:0">
${corpsClient(marque, contenu)}
</body>
</html>`;
