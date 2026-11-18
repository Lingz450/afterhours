import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";
import { attachRealtime } from "./server/realtime.mjs";
import { createApiRouter } from './server/database.mjs';

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: "afterhours-room-server",
      configureServer(server) {
        server.middlewares.use(createApiRouter());
        if (server.httpServer) {
          const io = attachRealtime(server.httpServer);
          server.httpServer.once("close", () => io.close());
        }
      },
    },
  ],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  server: { host: "127.0.0.1", port: 5173, strictPort: true },
  build: { rolldownOptions: { output: { codeSplitting: { groups: [
    { name: "react", test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
    { name: "motion", test: /node_modules[\\/](motion|motion-dom|motion-utils|framer-motion)[\\/]/ },
    { name: "ui", test: /node_modules[\\/](@radix-ui|radix-ui)[\\/]/ },
    { name: "cards", test: /src[\\/]data[\\/]/ },
  ] } } } },
});
