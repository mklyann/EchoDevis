const euros = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

export const formatEuros = (n: number) => euros.format(n);
export const formatPercent = (ratio: number) => `${Math.round(ratio * 100)} %`;
