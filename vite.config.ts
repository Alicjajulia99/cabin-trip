import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base "./" makes the built site work from any GitHub Pages path,
// e.g. https://you.github.io/cabin-trip/
export default defineConfig({
  base: "./",
  plugins: [react()],
});
