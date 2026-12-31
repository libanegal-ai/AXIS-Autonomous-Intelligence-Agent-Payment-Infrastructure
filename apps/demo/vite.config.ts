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
          if (id.includes("/node_modules/@reown/")) {
            return "reown-appkit";
          }
          if (id.includes("/node_modules/@walletconnect/")) {
            return "walletconnect-core";
          }
          if (id.includes("/node_modules/viem/")) {
            return "viem";
          }
          if (id.includes("/node_modules/ox/")) {
            return "ox";
          }
          if (id.includes("/node_modules/@creit.tech/stellar-wallets-kit/")) {
            return "stellar-wallet-kit";
          }
          return undefined;
        },
      },
    },
  },
});
