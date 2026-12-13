import { Request, Response, NextFunction } from "express";
import { env } from "../config/env";

export function notFoundHandler(_req: Request, res: Response) {
  res.status(404).json({ error: "İstenen API uç noktası bulunamadı." });
}

export function globalErrorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  const statusCode = Number(err?.status || err?.statusCode) || 500;
  if (statusCode >= 500) console.error("Server error:", err);

  // Client errors carry safe, user-facing messages; hide internals for 5xx in production.
  const message =
    statusCode < 500 || !env.isProd
      ? err?.message || "İstek işlenemedi."
      : "Sunucuda beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.";

  res.status(statusCode).json({
    error: message,
    ...(!env.isProd && statusCode >= 500 && { stack: err?.stack }),
  });
}
