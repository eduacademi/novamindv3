import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../server/app";

const app = createApp();

describe("API app", () => {
  it("reports health", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
  });

  it("returns JSON 404 for unknown API routes", async () => {
    const res = await request(app).get("/api/does-not-exist");
    expect(res.status).toBe(404);
    expect(res.type).toMatch(/json/);
  });

  it("returns an anonymous profile without a token", async () => {
    const res = await request(app).get("/api/me");
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ user: null, isAdmin: false });
  });

  it("rejects invalid bearer tokens on protected routes", async () => {
    const res = await request(app).get("/api/extension/pop").set("Authorization", "Bearer invalid");
    expect(res.status).toBe(401);
  });

  it("requires an auth token for AI chat", async () => {
    const res = await request(app).post("/api/gemini/chat").send({ message: "hi" });
    expect([401, 503]).toContain(res.status);
  });

  it("rejects extension saves with an unknown token", async () => {
    const res = await request(app)
      .post("/api/extension/save")
      .set("x-extension-token", "nmx_unknown")
      .send({ url: "https://example.com" });
    expect(res.status).toBe(401);
  });
});

describe("admin", () => {
  it("denies access without credentials or with the old hardcoded password", async () => {
    expect((await request(app).get("/api/admin/metrics")).status).toBe(403);
    expect((await request(app).get("/api/admin/metrics").set("x-admin-secret", "maviadam123")).status).toBe(403);
  });

  it("allows the configured admin secret", async () => {
    const res = await request(app).get("/api/admin/metrics").set("x-admin-secret", "test-admin-secret");
    expect(res.status).toBe(200);
  });

  it("no longer exposes a password login endpoint", async () => {
    const res = await request(app).post("/api/admin/login").send({ password: "admin123" });
    expect(res.status).not.toBe(200);
  });
});

describe("metadata SSRF guard", () => {
  it.each(["http://169.254.169.254/latest/meta-data/", "http://localhost:3000/api/health", "file:///etc/passwd"])(
    "refuses %s",
    async (url) => {
      const res = await request(app).post("/api/metadata").send({ url });
      expect(res.status).toBe(400);
    },
  );
});

describe("payment webhook", () => {
  it("rejects unsigned notifications", async () => {
    const res = await request(app)
      .post("/api/subscription/webhook/shopier")
      .type("form")
      .send({ platform_order_id: "NM_PRO_M_victim_1", status: "success" });
    expect(res.status).toBe(400);
  });
});
