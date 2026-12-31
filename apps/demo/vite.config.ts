import { defineConfig } from "vite";

// Let Rollup follow the wallet kit's dynamic-import graph instead of forcing
// WalletConnect/Reown packages into oversized, cyclic manual vendor chunks.
export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks: undefined,
      },
    },
  },
});
