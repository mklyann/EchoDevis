import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  // Le logo (8 Ko) est intégré au code.
  build: { assetsInlineLimit: 10000 },
  plugins: [react()],
});
