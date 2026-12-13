import crypto from "crypto";
import { describe, expect, it } from "vitest";
import { parseOrderId, verifyShopierWebhookSignature } from "../../server/services/paymentService";

describe("parseOrderId", () => {
  it("parses monthly and yearly orders", () => {
    expect(parseOrderId("NM_PRO_M_user123_1700000000000")).toEqual({ plan: "pro", durationDays: 30, userId: "user123" });
    expect(parseOrderId("NM_PREMIUM_Y_abc_1700000000000")).toEqual({ plan: "premium", durationDays: 365, userId: "abc" });
  });

  it("keeps underscores inside the user id", () => {
    expect(parseOrderId("NM_PRO_M_a_b_c_123")?.userId).toBe("a_b_c");
  });

  it("rejects unknown formats and plans", () => {
    expect(parseOrderId("")).toBeNull();
    expect(parseOrderId("NM_FREE_M_u_1")).toBeNull();
    expect(parseOrderId("XX_PRO_M_u_1")).toBeNull();
    expect(parseOrderId("NM_PRO_M_1")).toBeNull();
  });
});

describe("verifyShopierWebhookSignature", () => {
  const sign = (b: Record<string, string>) =>
    crypto
      .createHash("sha256")
      .update(`${b.random_nr}${b.platform_order_id}${b.total_order_value}test-shopier-secret`)
      .digest("base64");

  const body = { random_nr: "42", platform_order_id: "NM_PRO_M_u_1", total_order_value: "99.00" };

  it("accepts a correctly signed payload", () => {
    expect(verifyShopierWebhookSignature({ ...body, signature: sign(body) })).toBe(true);
  });

  it("rejects tampered or unsigned payloads", () => {
    const signature = sign(body);
    expect(verifyShopierWebhookSignature({ ...body, total_order_value: "1.00", signature })).toBe(false);
    expect(verifyShopierWebhookSignature(body)).toBe(false);
    expect(verifyShopierWebhookSignature({ ...body, signature: "x" })).toBe(false);
  });
});
