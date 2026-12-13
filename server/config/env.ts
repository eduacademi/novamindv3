import "dotenv/config";
import fs from "fs";
import path from "path";

/** Central, typed access to runtime configuration. */
function readClientFirebaseConfig(): { projectId?: string; firestoreDatabaseId?: string } {
  try {
    const p = path.join(process.cwd(), "firebase-applet-config.json");
    return JSON.parse(fs.readFileSync(p, "utf-8"));
  } catch {
    return {};
  }
}

const clientCfg = readClientFirebaseConfig();

export const env = {
  isProd: process.env.NODE_ENV === "production",
  isVercel: !!process.env.VERCEL,
  port: Number(process.env.PORT) || 3000,
  appUrl: (process.env.APP_URL || "").replace(/\/$/, ""),
  /** Comma separated list of extra CORS origins. */
  extraOrigins: (process.env.CORS_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean),

  firebaseProjectId: process.env.FIREBASE_PROJECT_ID || clientCfg.projectId || "",
  firestoreDatabaseId: process.env.FIRESTORE_DATABASE_ID || clientCfg.firestoreDatabaseId || "(default)",
  firebaseServiceAccount: process.env.FIREBASE_SERVICE_ACCOUNT_KEY || "",

  adminEmails: (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean),
  adminSecret: (process.env.ADMIN_SECRET_KEY || "").trim(),

  geminiModel: process.env.GEMINI_MODEL || "gemini-3.6-flash",

  shopierApiKey: process.env.SHOPIER_API_KEY || "",
  shopierApiSecret: process.env.SHOPIER_API_SECRET || "",
  allowTestCheckout: process.env.ALLOW_TEST_CHECKOUT === "true",
};
