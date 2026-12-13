import { FieldValue } from "firebase-admin/firestore";
import { getAdminDb } from "../config/firebase";

export type UsageFeature = "categorize" | "mindmap" | "ideas" | "chat";

const PERIOD: Record<UsageFeature, "day" | "month"> = {
  categorize: "day",
  chat: "day",
  mindmap: "month",
  ideas: "month",
};

function periodKey(feature: UsageFeature, now = new Date()): string {
  const iso = now.toISOString();
  return PERIOD[feature] === "day" ? iso.slice(0, 10) : iso.slice(0, 7);
}

// In-memory fallback (per instance) when Firestore admin is not configured.
const memory = new Map<string, number>();

export async function getUsage(uid: string, feature: UsageFeature): Promise<number> {
  const key = periodKey(feature);
  const db = getAdminDb();
  if (db) {
    try {
      const snap = await db.collection("users").doc(uid).collection("usage").doc(key).get();
      return Number(snap.get(feature) || 0);
    } catch (e) {
      console.warn("Usage read fallback:", (e as Error).message);
    }
  }
  return memory.get(`${uid}:${key}:${feature}`) || 0;
}

export async function incrementUsage(uid: string, feature: UsageFeature, by = 1): Promise<void> {
  const key = periodKey(feature);
  const db = getAdminDb();
  if (db) {
    try {
      await db
        .collection("users")
        .doc(uid)
        .collection("usage")
        .doc(key)
        .set({ [feature]: FieldValue.increment(by), updatedAt: Date.now() }, { merge: true });
      return;
    } catch (e) {
      console.warn("Usage write fallback:", (e as Error).message);
    }
  }
  const mk = `${uid}:${key}:${feature}`;
  memory.set(mk, (memory.get(mk) || 0) + by);
}

export async function getUsageSummary(uid: string) {
  const [categorize, chat, mindmap, ideas] = await Promise.all([
    getUsage(uid, "categorize"),
    getUsage(uid, "chat"),
    getUsage(uid, "mindmap"),
    getUsage(uid, "ideas"),
  ]);
  return { categorize, chat, mindmap, ideas };
}
