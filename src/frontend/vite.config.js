import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    // proxy keeps the client calling relative /api paths in dev, same as in production;
    // trailing slash avoids matching the frontend's own src/api.js module request
    proxy: {
      "/api/": "http://localhost:5000",
    },
  },
});
