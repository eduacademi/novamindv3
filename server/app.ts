import express from "express";
import helmet from "helmet";

import { corsMiddleware } from "./middleware/cors";
import { apiLimiter } from "./middleware/rateLimit";
import { globalErrorHandler, notFoundHandler } from "./middleware/errorHandler";

import metadataRoutes from "./routes/metadata";
import geminiRoutes from "./routes/gemini";
import extensionRoutes from "./routes/extension";
import subscriptionRoutes from "./routes/subscription";
import graphRoutes from "./routes/graph";
import adminRoutes from "./routes/admin";
import meRoutes from "./routes/me";

/** Pure Express API application (no static hosting, no listen). Shared by Vercel, Render and local dev. */
export function createApp() {
  const app = express();
  app.set("trust proxy", 1);
  app.disable("x-powered-by");

  app.use(
    helmet({
      contentSecurityPolicy: false, // SPA + Vite dev; CSP is set at the hosting layer
      crossOriginResourcePolicy: { policy: "cross-origin" },
      crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" }, // Firebase Google popup sign-in
    })
  );
  app.use("/api", corsMiddleware);
  app.use(express.json({ limit: "2mb" }));
  app.use(express.urlencoded({ extended: false, limit: "100kb" })); // payment webhooks

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", timestamp: Date.now() });
  });

  app.use("/api", apiLimiter);
  app.use("/api", meRoutes);
  app.use("/api", metadataRoutes);
  app.use("/api", geminiRoutes);
  app.use("/api", extensionRoutes);
  app.use("/api", subscriptionRoutes);
  app.use("/api", graphRoutes);
  app.use("/api", adminRoutes);

  app.use("/api", notFoundHandler);
  app.use(globalErrorHandler);
  return app;
}

const app = createApp();
export default app;
