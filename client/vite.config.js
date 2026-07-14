import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// During local dev, requests to /api and /uploads are forwarded to the
// Express server on port 4000, so the browser only ever talks to one origin.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": "http://localhost:4000",
      "/uploads": "http://localhost:4000",
    },
  },
});
