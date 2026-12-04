import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const src = fileURLToPath(new URL("./src", import.meta.url));

// https://vitejs.dev/config/
export default defineConfig({
  // This changes the out put dir from dist to build
  // comment this out if that isn't relevant for your project
  build: {
    outDir: "build",
    chunkSizeWarningLimit: 2000,
    // Vite 7 moved the default to "baseline-widely-available" (Safari 16, Chrome 107).
    // This is Vite 6's default, so iOS/Safari 14-15 keep working.
    target: ["es2020", "edge88", "firefox78", "chrome87", "safari14"],
  },
  resolve: {
    // Imports like "components/AppIcon" start at src/ (jsconfig.json's baseUrl, for the editor).
    alias: [{ find: /^(components|hooks|lib|pages|styles|utils)\//, replacement: `${src}/$1/` }],
  },
  plugins: [react()],
  server: {
    port: "4028",
    host: "0.0.0.0",
    strictPort: true,
    // tmp/ holds the screenshot harness and test output (thousands of files per run);
    // watching it kept the dev server busy on a full CPU core.
    watch: { ignored: ["**/tmp/**", "**/build/**"] },
  }
});
