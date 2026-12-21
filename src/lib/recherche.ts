import { Devis } from "./types.js";

export const sansAccent = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export const correspond = (d: Devis, recherche: string) =>
  sansAccent(`${d.client.prenom} ${d.client.nom} ${d.numero} ${d.travaux}`).includes(sansAccent(recherche.trim()));
