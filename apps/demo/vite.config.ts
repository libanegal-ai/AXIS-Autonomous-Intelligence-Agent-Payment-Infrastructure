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
          // Split the large AppKit and WalletConnect dependency families by
          // package so no single vendor chunk exceeds the 500 KiB CI budget.
          const reownPackage = id.match(/\\/node_modules\\/@reown\\/([^/]+)\\//)?.[1];
          if (reownPackage) {
            return `reown-${reownPackage.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
          }
          const walletConnectPackage = id.match(/\\/node_modules\\/@walletconnect\\/([^/]+)\\//)?.[1];
          if (walletConnectPackage) {
            return `wc-${walletConnectPackage.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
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
