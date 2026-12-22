// Part retirée de chaque côté, de 0 à 0,45.
export type Coupe = Record<"gauche" | "droite" | "haut" | "bas", number>;
export const SANS_COUPE: Coupe = { gauche: 0, droite: 0, haut: 0, bas: 0 };
export const TAILLE_MAX_LOGO = 5;

const TRAVAIL = 1200;
// Affiché sur 44 px de haut dans les e-mails : quatre fois plus suffit aux écrans les plus fins.
const SORTIE = { largeur: 640, hauteur: 176 };

// Marges vides autour du dessin. Avec de la transparence, seul le transparent est vide : un texte blanc fait partie du logo.
export function marges(pixels: Uint8ClampedArray, largeur: number, hauteur: number): Coupe {
  let transparent = false;
  for (let i = 3; i < pixels.length && !transparent; i += 4) transparent = pixels[i] < 16;
  let [g, d, h, b] = [largeur, -1, hauteur, -1];
  for (let y = 0; y < hauteur; y++)
    for (let x = 0; x < largeur; x++) {
      const i = (y * largeur + x) * 4;
      const vide = transparent ? pixels[i + 3] < 16 : Math.min(pixels[i], pixels[i + 1], pixels[i + 2]) > 245;
      if (vide) continue;
      g = Math.min(g, x);
      d = Math.max(d, x);
      h = Math.min(h, y);
      b = Math.max(b, y);
    }
  if (d < 0) return SANS_COUPE;
  const part = (n: number, total: number) => Math.min(0.45, n / total);
  return { gauche: part(g, largeur), droite: part(largeur - 1 - d, largeur), haut: part(h, hauteur), bas: part(hauteur - 1 - b, hauteur) };
}

// Renvoie le problème, ou rien si l'image s'affiche.
export async function verifierAdresse(url: string) {
  if (!/^https?:\/\//i.test(url)) return "L'adresse du logo doit commencer par https://. Rien n'a été enregistré.";
  const image = Object.assign(new Image(), { src: url });
  return image.decode().then(
    () => "",
    () => "Cette adresse de logo n'affiche aucune image. Copiez l'adresse de l'image elle-même, ou déposez le fichier. Rien n'a été enregistré.",
  );
}

export async function ouvrirLogo(fichier: File) {
  if (!["image/png", "image/jpeg", "image/webp", "image/svg+xml"].includes(fichier.type)) throw new Error("Ce format n'est pas accepté. Choisissez un logo en PNG, JPG, WebP ou SVG.");
  if (fichier.size > TAILLE_MAX_LOGO * 1024 * 1024) throw new Error(`Ce fichier dépasse ${TAILLE_MAX_LOGO} Mo. Choisissez une version plus légère.`);
  const adresse = URL.createObjectURL(fichier);
  try {
    const source = Object.assign(new Image(), { src: adresse });
    await source.decode();
    // Un SVG sans dimensions n'en annonce aucune dans certains navigateurs.
    const [w, h] = [source.naturalWidth || 600, source.naturalHeight || 200];
    const vectoriel = fichier.type === "image/svg+xml";
    const echelle = vectoriel ? TRAVAIL / Math.max(w, h) : Math.min(1, TRAVAIL / Math.max(w, h));
    const image = dessiner(source, w * echelle, h * echelle);
    const { data } = image.getContext("2d")!.getImageData(0, 0, image.width, image.height);
    return { image, coupe: marges(data, image.width, image.height) };
  } catch {
    throw new Error("Cette image ne s'ouvre pas. Le fichier est peut-être abîmé : essayez une autre version du logo.");
  } finally {
    URL.revokeObjectURL(adresse);
  }
}

export function rogner(image: HTMLCanvasElement, c: Coupe) {
  const [w, h] = [image.width * (1 - c.gauche - c.droite), image.height * (1 - c.haut - c.bas)];
  const echelle = Math.min(1, SORTIE.largeur / w, SORTIE.hauteur / h);
  return dessiner(image, w * echelle, h * echelle, [image.width * c.gauche, image.height * c.haut, w, h]).toDataURL("image/png");
}

// Sans zone, l'image entière : un SVG sans dimensions serait mal découpé.
function dessiner(source: CanvasImageSource, largeur: number, hauteur: number, zone?: [number, number, number, number]) {
  const toile = Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(largeur)), height: Math.max(1, Math.round(hauteur)) });
  const ctx = toile.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  if (zone) ctx.drawImage(source, ...zone, 0, 0, toile.width, toile.height);
  else ctx.drawImage(source, 0, 0, toile.width, toile.height);
  return toile;
}
