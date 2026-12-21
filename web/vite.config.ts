import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";

// Modo dev (`npm run dev` na pasta do portal): as telas ficam na porta 3100,
// o mesmo endereço de sempre, e /api vai para o servidor do portal na 3101.
const portaApi = process.env.PORTAL_API_DEV_PORT || "3101";

export default defineConfig({
  plugins: [react()],
  server: {
    host: "::",
    port: 3100,
    strictPort: true,
    proxy: { "/api": `http://127.0.0.1:${portaApi}` },
  },
});
