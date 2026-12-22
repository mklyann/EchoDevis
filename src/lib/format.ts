import type { Devis } from "./types.js";

const euros = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

export const formatEuros = (n: number) => euros.format(n);
export const formatPercent = (ratio: number) => `${Math.round(ratio * 100)} %`;
export const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? "s" : ""}`;
export const nomClient = ({ client }: Pick<Devis, "client">) => `${client.prenom} ${client.nom}`.trim();
