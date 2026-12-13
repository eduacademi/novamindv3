import { describe, expect, it } from "vitest";
import { assertPublicHttpUrl, isPrivateAddress, safeEqual } from "../../server/lib/security";

describe("safeEqual", () => {
  it("compares strings in constant time", () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abd")).toBe(false);
    expect(safeEqual("abc", "abcd")).toBe(false);
    expect(safeEqual("", "")).toBe(true);
  });
});

describe("isPrivateAddress", () => {
  it.each([
    "10.0.0.1", "127.0.0.1", "0.0.0.0", "169.254.169.254", "172.16.5.4", "172.31.255.255",
    "192.168.1.1", "100.64.0.1", "224.0.0.1", "::1", "::", "fd00::1", "fe80::1", "::ffff:127.0.0.1",
  ])("treats %s as private", (ip) => expect(isPrivateAddress(ip)).toBe(true));

  it.each(["8.8.8.8", "1.1.1.1", "172.32.0.1", "2606:4700:4700::1111"])("treats %s as public", (ip) =>
    expect(isPrivateAddress(ip)).toBe(false),
  );
});

describe("assertPublicHttpUrl", () => {
  it("rejects malformed and non-http URLs", async () => {
    await expect(assertPublicHttpUrl("not a url")).rejects.toMatchObject({ status: 400 });
    await expect(assertPublicHttpUrl("file:///etc/passwd")).rejects.toMatchObject({ status: 400 });
    await expect(assertPublicHttpUrl("ftp://8.8.8.8/x")).rejects.toMatchObject({ status: 400 });
  });

  it("blocks internal hosts and metadata endpoints", async () => {
    for (const url of [
      "http://localhost:3000",
      "http://api.localhost",
      "http://metadata.google.internal/computeMetadata/v1/",
      "http://169.254.169.254/latest/meta-data/",
      "http://127.0.0.1:8080",
      "http://[::1]/",
      "http://10.1.2.3/",
    ]) {
      await expect(assertPublicHttpUrl(url), url).rejects.toMatchObject({ status: 400 });
    }
  });

  it("allows public IP literals", async () => {
    const url = await assertPublicHttpUrl("https://8.8.8.8/path?q=1");
    expect(url.hostname).toBe("8.8.8.8");
  });
});
