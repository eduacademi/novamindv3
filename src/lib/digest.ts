import { Card } from "../types";

/** Small deterministic string hash (FNV-1a). */
export function hash(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

const DAY = 86_400_000;

/**
 * Picks cards to resurface today. Deterministic per day (stable across
 * reloads), favouring cards that were saved a while ago and have notes —
 * a lightweight spaced-repetition heuristic.
 */
export function pickDailyCards(cards: Card[], count = 3, now = Date.now(), salt = ""): Card[] {
  const day = new Date(now).toISOString().slice(0, 10) + salt;
  return [...cards]
    .map((card) => {
      const ageDays = Math.max(0, (now - card.created_at) / DAY);
      // Classic review intervals: 1, 3, 7, 14, 30 days get a boost.
      const nearInterval = [1, 3, 7, 14, 30].some((d) => Math.abs(ageDays - d) < 0.75) ? 2 : 0;
      const score =
        nearInterval + Math.min(ageDays / 30, 1) + (card.note ? 0.5 : 0) + (card.is_favorite ? 0.3 : 0) +
        (hash(day + card.id) % 1000) / 1000;
      return { card, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .map((x) => x.card);
}
