import { Response, NextFunction } from "express";
import { firebaseAuth } from "../config/firebase";
import { env } from "../config/env";
import { safeEqual } from "../lib/security";
import { AuthenticatedRequest } from "../types/index";

const DEV_USER = { uid: "dev-local-user", email: "dev@localhost", isAnonymous: false };

async function decodeBearer(req: AuthenticatedRequest) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) return null;
  const token = header.slice(7).trim();
  if (!token || !firebaseAuth) return null;
  try {
    const decoded = await firebaseAuth.verifyIdToken(token);
    return {
      uid: decoded.uid,
      email: decoded.email,
      isAnonymous: decoded.firebase?.sign_in_provider === "anonymous",
    };
  } catch {
    return null;
  }
}

/** Requires a valid Firebase ID token. In local development a dev user is injected. */
export async function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const user = await decodeBearer(req);
  if (user) {
    req.user = user;
    return next();
  }
  if (!env.isProd && !process.env.STRICT_AUTH && !req.headers.authorization) {
    req.user = DEV_USER;
    return next();
  }
  return res.status(401).json({ error: "Oturum doğrulanamadı. Lütfen tekrar giriş yapın." });
}

/** Populates req.user when a valid token is present; never rejects. */
export async function optionalAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  const user = await decodeBearer(req);
  if (user) req.user = user;
  else if (!env.isProd && !process.env.STRICT_AUTH && !req.headers.authorization) req.user = DEV_USER;
  next();
}

export function isAdminUser(req: AuthenticatedRequest): boolean {
  const email = req.user?.email?.toLowerCase();
  if (email && !req.user?.isAnonymous && env.adminEmails.includes(email)) return true;
  const secret = String(req.headers["x-admin-secret"] || "").trim();
  return !!env.adminSecret && !!secret && safeEqual(secret, env.adminSecret);
}

/** Admin access: signed-in user whose email is in ADMIN_EMAILS, or matching ADMIN_SECRET_KEY header. */
export async function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const user = await decodeBearer(req);
  if (user) req.user = user;
  if (isAdminUser(req)) return next();
  return res.status(403).json({ error: "Bu işlem için yönetici yetkisi gerekiyor." });
}
