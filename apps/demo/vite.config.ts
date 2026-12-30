import { defineConfig } from "vite";

export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("/node_modules/@stellar/stellar-sdk/")) return "stellar-sdk";
          if (id.includes("/node_modules/@stellar/varial-sdk/")) return "varial-wallet";
          return undefined;
        },
      },
    },
  },
});
