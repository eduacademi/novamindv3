import { Router } from "express";
import { requireAuth, optionalAuth } from "../middleware/auth";
import { AuthenticatedRequest } from "../types/index";
import {
  createShopierCheckoutSession,
  verifyShopierWebhookSignature,
  updateUserSubscriptionInDb,
  getUserSubscriptionFromDb,
  parseOrderId,
  PRICING_CONFIG,
} from "../services/paymentService";
import { getUsageSummary } from "../services/usageService";
import { PLAN_LIMITS, PlanType } from "../types/subscription";
import { env } from "../config/env";

const router = Router();

router.get("/subscription/status", optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!req.user) {
      return res.json({ subscription: null, limits: PLAN_LIMITS.free, pricing: PRICING_CONFIG, usage: null });
    }
    const subscription = await getUserSubscriptionFromDb(req.user.uid);
    const [limits, usage] = [PLAN_LIMITS[subscription.plan || "free"], await getUsageSummary(req.user.uid)];
    return res.json({ subscription, limits, pricing: PRICING_CONFIG, usage });
  } catch (err) {
    next(err);
  }
});

router.post("/subscription/create-checkout", requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    if (req.user!.isAnonymous) {
      return res.status(403).json({ error: "Paket satın almak için önce bir hesapla giriş yapın." });
    }
    const { plan, billingPeriod = "monthly" } = req.body || {};
    if (!["pro", "premium"].includes(plan)) {
      return res.status(400).json({ error: "Geçerli bir paket seçin ('pro' veya 'premium')." });
    }
    const session = createShopierCheckoutSession({
      userId: req.user!.uid,
      userEmail: req.user!.email || "kullanici@novamind.app",
      plan: plan as PlanType,
      billingPeriod: billingPeriod === "yearly" ? "yearly" : "monthly",
    });
    return res.json(session);
  } catch (err) {
    next(err);
  }
});

// Shopier posts application/x-www-form-urlencoded callbacks.
router.post("/subscription/webhook/shopier", async (req, res, next) => {
  try {
    if (!verifyShopierWebhookSignature(req.body || {})) {
      return res.status(400).send("Invalid signature");
    }
    const { status, platform_order_id, buyer_email } = req.body;
    if (String(status).toLowerCase() === "success" || status === "1") {
      const order = parseOrderId(platform_order_id);
      if (order) {
        await updateUserSubscriptionInDb({
          userId: order.userId,
          plan: order.plan,
          durationDays: order.durationDays,
          paymentProvider: "shopier",
          orderId: platform_order_id,
          customerEmail: buyer_email,
        });
        console.log(`Payment confirmed for order ${platform_order_id}`);
      }
    }
    return res.status(200).send("OK");
  } catch (err) {
    next(err);
  }
});

// Development-only payment simulation.
router.get("/subscription/test-checkout", async (req, res, next) => {
  try {
    if (env.isProd && !env.allowTestCheckout) {
      return res.status(403).send("Test ödemesi production ortamında kapalıdır.");
    }
    const order = parseOrderId(String(req.query.orderId || ""));
    if (!order) return res.status(400).send("Geçersiz sipariş.");
    await updateUserSubscriptionInDb({
      userId: order.userId,
      plan: order.plan,
      durationDays: order.durationDays,
      paymentProvider: "manual",
      orderId: String(req.query.orderId),
    });
    return res.redirect(`/?checkout=success&plan=${order.plan}`);
  } catch (err) {
    next(err);
  }
});

export default router;
