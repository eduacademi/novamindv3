import { useState, useCallback } from "react";
import { User } from "firebase/auth";
import { toast } from "sonner";
import { UserSubscription, PlanFeatureLimits, PlanType, PLAN_LIMITS } from "../../server/types/subscription";
import { apiJson } from "../lib/api";

export interface UsageSummary {
  categorize: number;
  chat: number;
  mindmap: number;
  ideas: number;
}

interface CheckoutSession {
  checkoutUrl: string;
  isTestMode: boolean;
  formData?: Record<string, string | number>;
}

/** Submits a hosted-payment form (Shopier expects a POST form submission). */
function submitPaymentForm(action: string, fields: Record<string, string | number>) {
  const form = document.createElement("form");
  form.method = "POST";
  form.action = action;
  Object.entries(fields).forEach(([name, value]) => {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = String(value);
    form.appendChild(input);
  });
  document.body.appendChild(form);
  form.submit();
}

export function useSubscription(currentUser: User | null) {
  const [subscription, setSubscription] = useState<UserSubscription | null>(null);
  const [limits, setLimits] = useState<PlanFeatureLimits>(PLAN_LIMITS.free);
  const [usage, setUsage] = useState<UsageSummary | null>(null);
  const [isPricingModalOpen, setIsPricingModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const refreshSubscription = useCallback(async () => {
    try {
      const data = await apiJson<{ subscription: UserSubscription | null; limits: PlanFeatureLimits; usage: UsageSummary | null }>(
        "/api/subscription/status"
      );
      setSubscription(data.subscription);
      setLimits(data.limits || PLAN_LIMITS.free);
      setUsage(data.usage);
    } catch (e) {
      console.warn("Subscription status unavailable:", e);
    }
  }, []);

  const initiateCheckout = async (plan: PlanType, billingPeriod: "monthly" | "yearly" = "monthly") => {
    if (!currentUser || currentUser.isAnonymous) {
      toast.info("Paket satın almak için önce giriş yapın.");
      return;
    }
    setIsLoading(true);
    try {
      const session = await apiJson<CheckoutSession>("/api/subscription/create-checkout", {
        method: "POST",
        body: JSON.stringify({ plan, billingPeriod }),
      });
      if (session.formData) submitPaymentForm(session.checkoutUrl, session.formData);
      else window.location.href = session.checkoutUrl;
    } catch (e: any) {
      toast.error(e?.message || "Ödeme sayfası açılamadı.");
    } finally {
      setIsLoading(false);
    }
  };

  return {
    subscription,
    limits,
    usage,
    isPricingModalOpen,
    setIsPricingModalOpen,
    initiateCheckout,
    isLoading,
    refreshSubscription,
  };
}
