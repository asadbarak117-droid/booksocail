import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "prompt",
      includeAssets: ["bookscial.svg", "offline.html"],
      manifest: {
        name: "BOOKSCIAL",
        short_name: "BOOKSCIAL",
        description: "A social digital library. Read. Share. Discuss. Connect.",
        theme_color: "#38251F",
        background_color: "#E8DCCB",
        display: "standalone",
        start_url: "/",
        scope: "/",
        icons: [
          {
            src: "/bookscial.svg",
            sizes: "any",
            type: "image/svg+xml",
            purpose: "any maskable",
          },
        ],
      },
      workbox: {
        navigateFallback: "/index.html",
        globPatterns: ["**/*.{js,css,html,svg,ico,png,woff2}"],
        cleanupOutdatedCaches: true,
        runtimeCaching: [],
      },
      devOptions: { enabled: false },
    }),
  ],
  server: { host: "0.0.0.0", port: 5173 },
});
