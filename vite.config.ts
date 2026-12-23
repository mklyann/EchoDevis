import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  // Le logo (8 Ko) est intégré au code.
  build: { assetsInlineLimit: 10000, manifest: true },
  // src/lib/site.ts sert aussi au serveur, qui lit process.env.
  define: { "process.env.VITE_SITE_URL": JSON.stringify(process.env.VITE_SITE_URL ?? "") },
  plugins: [react()],
});
