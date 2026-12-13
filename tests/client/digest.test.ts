import { describe, expect, it } from "vitest";
import { hash, pickDailyCards } from "../../src/lib/digest";
import type { Card } from "../../src/types";

const DAY = 86_400_000;
const now = Date.UTC(2026, 5, 15, 12);

const card = (id: string, ageDays: number, extra: Partial<Card> = {}): Card =>
  ({ id, url: `https://e.com/${id}`, title: id, platform: "other", created_at: now - ageDays * DAY, ...extra }) as Card;

describe("hash", () => {
  it("is deterministic and unsigned", () => {
    expect(hash("novamind")).toBe(hash("novamind"));
    expect(hash("a")).not.toBe(hash("b"));
    expect(hash("x")).toBeGreaterThanOrEqual(0);
  });
});

describe("pickDailyCards", () => {
  const cards = Array.from({ length: 20 }, (_, i) => card(`c${i}`, i * 2));

  it("returns the requested count without duplicates", () => {
    const picked = pickDailyCards(cards, 3, now);
    expect(picked).toHaveLength(3);
    expect(new Set(picked.map((c) => c.id)).size).toBe(3);
  });

  it("is stable within a day and changes across days", () => {
    const a = pickDailyCards(cards, 5, now).map((c) => c.id);
    const b = pickDailyCards(cards, 5, now + 3_600_000).map((c) => c.id);
    expect(a).toEqual(b);
    const days = new Set(
      Array.from({ length: 7 }, (_, d) => pickDailyCards(cards, 5, now + d * DAY).map((c) => c.id).join()),
    );
    expect(days.size).toBeGreaterThan(1);
  });

  it("handles small libraries", () => {
    expect(pickDailyCards([], 3, now)).toEqual([]);
    expect(pickDailyCards([card("only", 1)], 3, now)).toHaveLength(1);
  });
});
