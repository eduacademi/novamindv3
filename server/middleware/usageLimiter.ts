import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../types/index";
import { getUserSubscriptionFromDb } from "../services/paymentService";
import { getUsage, incrementUsage, UsageFeature } from "../services/usageService";
import { PLAN_LIMITS, PlanFeatureLimits } from "../types/subscription";

const LIMIT_FIELD: Record<UsageFeature, keyof PlanFeatureLimits> = {
  categorize: "maxDailyAiCategorize",
  chat: "maxDailyChat",
  mindmap: "maxMonthlyMindmaps",
  ideas: "maxMonthlyIdeas",
};

const MESSAGES: Record<UsageFeature, string> = {
  categorize: "Günlük AI kategorilendirme limitine ulaştınız.",
  chat: "Günlük AI asistan mesaj limitine ulaştınız.",
  mindmap: "Bu ayki Bilgi Haritası limitine ulaştınız.",
  ideas: "Bu ayki Fikir Üretici limitine ulaştınız.",
};

/**
 * Enforces plan quotas for AI features. Users who bring their own Gemini key
 * (x-gemini-api-key header) are not metered. Usage is recorded after the
 * response finishes successfully.
 */
export function checkAiUsageLimit(feature: UsageFeature) {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (req.headers["x-gemini-api-key"]) return next();

      const uid = req.user?.uid;
      if (!uid) {
        return res.status(401).json({ error: "AI özelliklerini kullanmak için oturum gerekli." });
      }

      const subscription = await getUserSubscriptionFromDb(uid);
      const limits = PLAN_LIMITS[subscription.plan || "free"];
      const max = limits[LIMIT_FIELD[feature]] as number;

      if (max !== -1) {
        const used = await getUsage(uid, feature);
        if (used >= max) {
          return res.status(402).json({
            error: `${MESSAGES[feature]} Pro pakete geçebilir veya Ayarlar'dan kendi Gemini API anahtarınızı ekleyebilirsiniz.`,
            requiresUpgrade: true,
            used,
            limit: max,
          });
        }
      }

      res.on("finish", () => {
        if (res.statusCode < 400) incrementUsage(uid, feature).catch(() => {});
      });
      next();
    } catch (err) {
      next(err);
    }
  };
}
