import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, ".") } },
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
    env: {
      NODE_ENV: "test",
      STRICT_AUTH: "1",
      ADMIN_SECRET_KEY: "test-admin-secret",
      SHOPIER_API_SECRET: "test-shopier-secret",
      GEMINI_API_KEY: "",
      FIREBASE_SERVICE_ACCOUNT_KEY: "",
      NEO4J_URI: "",
    },
  },
});
