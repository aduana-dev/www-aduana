import { defineConfig } from "astro/config"

export default defineConfig({
  site: "https://aduana.dev",
  build: { inlineStylesheets: "always" },
  // three.js is one lazy chunk, loaded after the page is readable.
  vite: { build: { chunkSizeWarningLimit: 700 } },
})
