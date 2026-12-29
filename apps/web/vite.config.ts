import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const API_URL = "http://localhost:3000";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // El `.env` de la raíz también tiene claves: a la web pasa solo esta variable.
  envDir: "../..",
  envPrefix: "DEMO_MODE",
  server: {
    port: 5173,
    strictPort: true,
    // En desarrollo, lo que empieza con /api se lo pasa a NestJS. El navegador ve una sola dirección.
    proxy: { "/api": API_URL },
  },
});
