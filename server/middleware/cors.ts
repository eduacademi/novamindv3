import cors from "cors";
import { env } from "../config/env";

const allowed = new Set(
  [env.appUrl, "http://localhost:3000", "http://localhost:5173", ...env.extraOrigins].filter(Boolean)
);
const vercelPreview = /^https:\/\/[a-z0-9-]+\.vercel\.app$/i;

export const corsMiddleware = cors({
  origin: (origin, callback) => {
    // Same-origin requests, curl, server-to-server (no Origin header)
    if (!origin) return callback(null, true);
    if (allowed.has(origin) || origin.startsWith("chrome-extension://") || vercelPreview.test(origin)) {
      return callback(null, true);
    }
    if (!env.isProd) return callback(null, true);
    return callback(null, false);
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "x-gemini-api-key", "x-admin-secret", "x-extension-token"],
  maxAge: 86400,
});
