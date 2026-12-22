// Seule source de l'adresse du site : métadonnées, sitemap, liens des e-mails et retours de connexion en dépendent.
export const SITE = (process.env.VITE_SITE_URL || "https://echodevis.fr").replace(/\/$/, "");
