import { Router, Response, NextFunction } from "express";
import crypto from "crypto";
import { ExtensionQueueItem, AuthenticatedRequest } from "../types/index";
import { requireAuth, optionalAuth } from "../middleware/auth";
import { getAdminDb } from "../config/firebase";

const router = Router();

// In-memory fallbacks (single instance / local dev only).
const memoryQueues = new Map<string, ExtensionQueueItem[]>();
const memoryTokens = new Map<string, string>(); // tokenHash -> uid

const hash = (t: string) => crypto.createHash("sha256").update(t).digest("hex");

async function uidFromExtensionToken(token: string): Promise<string | null> {
  if (!token || token.length < 20) return null;
  const h = hash(token);
  const db = getAdminDb();
  if (db) {
    try {
      const snap = await db.collection("extensionTokens").doc(h).get();
      if (snap.exists) return String(snap.get("uid"));
    } catch (e) {
      console.warn("Extension token lookup failed:", (e as Error).message);
    }
  }
  return memoryTokens.get(h) || null;
}

/** Accepts either a Firebase bearer token or a personal extension token. */
async function extensionAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const extToken = String(req.headers["x-extension-token"] || "");
  if (extToken) {
    const uid = await uidFromExtensionToken(extToken);
    if (!uid) return res.status(401).json({ error: "Eklenti anahtarı geçersiz. Uygulamadan yeni anahtar oluşturun." });
    req.user = { uid };
    return next();
  }
  return optionalAuth(req, res, () => {
    if (!req.user) return res.status(401).json({ error: "Eklenti anahtarı gerekli." });
    next();
  });
}

// Issue a new personal extension token (shown to the user once).
router.post("/extension/token", requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const uid = req.user!.uid;
    const token = `nmx_${crypto.randomBytes(24).toString("base64url")}`;
    const h = hash(token);
    const db = getAdminDb();
    if (db) {
      await db.collection("extensionTokens").doc(h).set({ uid, createdAt: Date.now() });
    } else {
      memoryTokens.set(h, uid);
    }
    res.json({ token });
  } catch (err) {
    next(err);
  }
});

router.post("/extension/save", extensionAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const uid = req.user!.uid;
    const { url, title, description, note, platform, thumbnail_url, author } = req.body || {};
    if (!url || typeof url !== "string" || !/^https?:\/\//i.test(url)) {
      return res.status(400).json({ error: "Geçerli bir URL gerekli." });
    }
    const clip = (v: unknown, n: number) => (typeof v === "string" && v ? v.slice(0, n) : null);
    const item: ExtensionQueueItem = {
      id: `card-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      url: url.slice(0, 2048),
      title: clip(title, 300),
      description: clip(description, 1000),
      thumbnail_url: clip(thumbnail_url, 2048),
      author: clip(author, 200),
      platform: clip(platform, 30) || "other",
      note: clip(note, 4000) || "",
      tags: [],
      category: null,
      metadata_source: "extension",
      created_at: Date.now(),
    };

    const db = getAdminDb();
    if (db) {
      await db.collection("users").doc(uid).collection("pendingQueue").doc(item.id).set(item);
    } else {
      const q = memoryQueues.get(uid) || [];
      q.push(item);
      memoryQueues.set(uid, q.slice(-100));
    }
    return res.json({ success: true, item });
  } catch (err) {
    next(err);
  }
});

router.get("/extension/pop", requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const uid = req.user!.uid;
    const db = getAdminDb();
    let items: ExtensionQueueItem[] = [];
    if (db) {
      const snapshot = await db.collection("users").doc(uid).collection("pendingQueue").limit(50).get();
      items = snapshot.docs.map((d) => d.data() as ExtensionQueueItem);
      if (items.length > 0) {
        const batch = db.batch();
        snapshot.docs.forEach((d) => batch.delete(d.ref));
        await batch.commit();
      }
    } else {
      items = memoryQueues.get(uid) || [];
      memoryQueues.set(uid, []);
    }
    return res.json({ items });
  } catch (err) {
    next(err);
  }
});

export default router;
