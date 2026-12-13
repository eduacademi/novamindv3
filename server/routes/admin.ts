import { Router } from "express";
import { GoogleGenAI } from "@google/genai";
import { apiKeyRouter } from "../services/apiKeyRouter";
import { PRICING_CONFIG } from "../services/paymentService";
import { requireAdmin } from "../middleware/auth";
import { getAdminDb } from "../config/firebase";
import { env } from "../config/env";

const router = Router();
router.use("/admin", requireAdmin);

router.get("/admin/metrics", (_req, res) => {
  res.json({
    timestamp: Date.now(),
    router: apiKeyRouter.getMetrics(),
    model: env.geminiModel,
    firestore: { adminConfigured: !!getAdminDb(), databaseId: env.firestoreDatabaseId },
    neo4j: { configured: !!process.env.NEO4J_URI },
    payment: {
      shopierConfigured: !!(env.shopierApiKey && env.shopierApiSecret),
      pricingConfig: PRICING_CONFIG,
    },
  });
});

router.get("/admin/keys", (_req, res) => {
  res.json({ keys: apiKeyRouter.getKeysPool(), metrics: apiKeyRouter.getMetrics() });
});

router.post("/admin/keys", (req, res) => {
  const { key, label, isFree } = req.body || {};
  if (!key || typeof key !== "string" || key.trim().length < 10) {
    return res.status(400).json({ error: "Geçerli bir API anahtarı zorunludur." });
  }
  const added = apiKeyRouter.addKey({
    key: key.trim(),
    label: String(label || `Anahtar #${Date.now().toString().slice(-4)}`).slice(0, 80),
    isFree: isFree !== false,
  });
  res.json({ success: true, key: { id: added.id, label: added.label } });
});

router.delete("/admin/keys/:id", (req, res) => {
  if (apiKeyRouter.removeKey(req.params.id)) return res.json({ success: true });
  res.status(404).json({ error: "API anahtarı bulunamadı." });
});

router.post("/admin/keys/:id/toggle", (req, res) => {
  if (apiKeyRouter.toggleKeyActive(req.params.id)) return res.json({ success: true });
  res.status(404).json({ error: "API anahtarı bulunamadı." });
});

router.post("/admin/keys/test", async (req, res) => {
  const targetKey = (req.body?.key as string) || apiKeyRouter.getNextApiKey();
  if (!targetKey) return res.status(400).json({ error: "Test edilecek API anahtarı bulunamadı." });
  try {
    const ai = new GoogleGenAI({ apiKey: targetKey });
    const r = await ai.models.generateContent({ model: env.geminiModel, contents: "Reply with: OK" });
    res.json({ success: true, message: "API anahtarı doğrulandı.", response: r.text?.trim() || "OK" });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err?.message || "API anahtarı testi başarısız." });
  }
});

export default router;
