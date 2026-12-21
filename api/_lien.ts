import { createHmac } from "node:crypto";

export const signature = (devisId: string) =>
  createHmac("sha256", process.env.CRON_SECRET ?? "").update(devisId).digest("hex").slice(0, 32);

export const lienDesinscription = (devisId: string) =>
  `${process.env.APP_URL}/api/desinscription?d=${devisId}&s=${signature(devisId)}`;
