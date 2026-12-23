import { Devis } from "./types.js";

export const sansAccent = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Un trait d'union vaut une espace, dans la recherche comme dans le devis.
const simplifier = (s: string) => sansAccent(s).replace(/-/g, " ");

// Chaque mot cherché doit se trouver dans le devis, dans n'importe quel ordre.
export function correspond(d: Devis, recherche: string) {
  const texte = simplifier(`${d.client.prenom} ${d.client.nom} ${d.numero} ${d.travaux}`);
  return recherche.split(/[\s'’,]+/).every((mot) => texte.includes(simplifier(mot)));
}
