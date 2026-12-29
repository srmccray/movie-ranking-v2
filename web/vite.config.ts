import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { cspHeader } from "./csp";

const DEV_NONCE = "mr-dev-only";

export default defineConfig(({ command }) => ({
  ...(command === "serve" ? { html: { cspNonce: DEV_NONCE } } : {}),
  plugins: [
    react(),
    ...(command === "serve"
      ? [
          {
            name: "dev-csp-nonce",
            transformIndexHtml(html: string) {
              return html.replace(/<script\b/g, `<script nonce="${DEV_NONCE}"`);
            },
          },
        ]
      : []),
  ],
  server: {
    port: 5173,
    headers: {
      "Content-Security-Policy": cspHeader({ devNonce: DEV_NONCE }),
    },
    proxy: {
      "/api": {
        target: "http://127.0.0.1:8100",
        changeOrigin: false,
      },
      "/healthz": {
        target: "http://127.0.0.1:8100",
        changeOrigin: false,
      },
    },
  },
  preview: {
    headers: {
      "Content-Security-Policy": cspHeader(),
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: "./src/test-setup.ts",
    testTimeout: 15000,
    exclude: ["node_modules/**", "e2e/**"],
  },
}));
