import { defineConfig } from "vite";

export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        // Keep the wallet provider and Stellar SDK in separately cached chunks.
        // This reduces the entry bundle without changing wallet/signing behavior.
        manualChunks(id) {
          if (id.includes("/node_modules/@stellar/varial-sdk/")) {
            return "wallet-provider";
          }
          if (id.includes("/node_modules/@stellar/stellar-sdk/")) {
            return "stellar-sdk";
          }
          return undefined;
        },
      },
    },
  },
});
