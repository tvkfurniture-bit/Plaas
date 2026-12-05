import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: "./",
  build: {
    outDir: "dist",
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          react_vendor: ["react", "react-dom", "react-router-dom"],
          xlsx_vendor: ["xlsx"],
          icons_vendor: ["lucide-react"]
        }
      }
    }
  },
  server: {
    port: 5173,
    open: false
  }
});
