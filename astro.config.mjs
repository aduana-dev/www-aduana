import { defineConfig } from "astro/config"

export default defineConfig({
  // The Pages workflow sets both, so the page works under /www-aduana/ and on its own domain.
  site: process.env.SITE || "https://aduana.dev",
  base: process.env.BASE_PATH || "/",
  build: { inlineStylesheets: "always" },
  // three.js is one lazy chunk, loaded after the page is readable.
  vite: { build: { chunkSizeWarningLimit: 700 } },
})
