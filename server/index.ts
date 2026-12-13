import path from "path";
import express from "express";
import app from "./app";
import { env } from "./config/env";
import { globalErrorHandler } from "./middleware/errorHandler";

/** Standalone server: Vite middleware in development, static SPA in production. */
async function start() {
  if (!env.isProd) {
    const { createServer } = await import("vite");
    const vite = await createServer({ server: { middlewareMode: true }, appType: "spa" });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath, { index: false, maxAge: "1h" }));
    app.use("/assets", express.static(path.join(distPath, "assets"), { immutable: true, maxAge: "1y" }));
    app.get("/landing", (_req, res) => res.sendFile(path.join(distPath, "landing.html")));
    app.get("*", (_req, res) => res.sendFile(path.join(distPath, "index.html")));
  }
  app.use(globalErrorHandler);

  app.listen(env.port, "0.0.0.0", () => {
    console.log(`NovaMind server running on http://localhost:${env.port} (${env.isProd ? "production" : "development"})`);
  });
}

start().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
