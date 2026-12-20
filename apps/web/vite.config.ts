import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // Repository Pages sites are served below /<repository>/.
  base: process.env.GITHUB_PAGES === "true" ? "/Something/" : "/",
  server: { port: 5173 }
});
