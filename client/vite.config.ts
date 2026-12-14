import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Listen on all interfaces so phones on the same LAN can reach the app.
    host: true,
    // Same-origin dev setup: the browser calls /api on this same host and
    // Vite forwards it to the backend. Session cookies (SameSite=Lax) then
    // work from localhost, the LAN IP or a phone, with no CORS in dev.
    proxy: {
      "/api": "http://localhost:3000",
    },
  },
});
