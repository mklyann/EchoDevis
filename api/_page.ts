const ENTITES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const echapper = (s: string) => s.replace(/[&<>"']/g, (c) => ENTITES[c]);

// La seule page que voit le client de l'artisan : elle dit de qui vient la relance.
export function pageDesinscription(message: string, entreprise = "") {
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Désinscription</title>
<style>
@font-face { font-family: Archivo; src: url("/fonts/archivo.woff2") format("woff2"); font-weight: 100 900; font-stretch: 62% 125%; }
body { margin: 0; background: #fcf8f2; color: #0b1b3a; font: 17px/1.5 Archivo, system-ui, sans-serif; }
main { max-width: 32em; margin: 12vh auto 0; padding: 0 20px; }
h1 { font-size: 28px; font-stretch: 112%; line-height: 1.2; margin: 0 0 12px; }
footer { margin-top: 48px; padding-top: 20px; border-top: 1px solid #ebe4d8; color: #5b6377; font-size: 14px; }
img { display: block; height: 32px; margin-bottom: 8px; }
</style>
</head>
<body>
<main>
<h1>${echapper(entreprise || "Désinscription")}</h1>
<p>${echapper(message)}</p>
<footer><img src="/logo.png" alt="ÉchoDevis">ÉchoDevis envoie les relances de devis pour le compte des artisans.</footer>
</main>
</body>
</html>`;
}
