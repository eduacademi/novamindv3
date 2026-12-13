import React, { useMemo, useState } from "react";
import { Bell, Check, RefreshCw, Sparkles } from "lucide-react";
import { Card, ReminderItem } from "../types";
import { PLATFORMS } from "../lib/platformHelper";
import { decodeHTMLEntities } from "../lib/textHelper";
import { pickDailyCards } from "../lib/digest";

interface WeeklyDigestWidgetProps {
  cards: Card[];
  onOpenPreview: (card: Card) => void;
  onAddReminder: (item: Omit<ReminderItem, "id" | "created_at">) => void;
}

/** "Rediscover": older saved items you may have forgotten about. */
export const WeeklyDigestWidget: React.FC<WeeklyDigestWidgetProps> = ({ cards, onOpenPreview, onAddReminder }) => {
  const [round, setRound] = useState(0);
  const [added, setAdded] = useState<Record<string, boolean>>({});

  const items = useMemo(() => {
    const daily = new Set(pickDailyCards(cards, 3).map((c) => c.id));
    const pool = cards.filter((c) => !daily.has(c.id));
    return pickDailyCards(pool.length >= 3 ? pool : cards, 4, Date.now(), `r${round}`);
  }, [cards, round]);

  const remind = (card: Card) => {
    const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
    onAddReminder({
      title: `Gözden geçir: ${decodeHTMLEntities(card.title) || "Kaydedilen içerik"}`,
      due_date: tomorrow,
      due_time: "20:00",
      priority: "normal",
      note: card.url || card.note || "",
      card_id: card.id,
      card_title: card.title || undefined,
      is_completed: false,
    });
    setAdded((p) => ({ ...p, [card.id]: true }));
  };

  if (items.length === 0) return null;

  return (
    <section className="nm-card h-full">
      <div className="flex items-center justify-between border-b border-border px-5 py-3">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-warning-soft text-warning">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-fg">Yeniden keşfet</h3>
            <p className="text-xs text-fg-subtle">Bir süredir bakmadığın kaynaklar</p>
          </div>
        </div>
        <button onClick={() => setRound((r) => r + 1)} className="nm-btn-ghost h-8 w-8 px-0" title="Başka öneriler" aria-label="Yenile">
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>
      <ul className="divide-y divide-border">
        {items.map((card) => (
          <li key={card.id} className="flex items-center gap-3 px-5 py-3">
            <button onClick={() => onOpenPreview(card)} className="min-w-0 flex-1 text-left cursor-pointer">
              <p className="truncate text-sm font-medium text-fg hover:text-primary">
                {decodeHTMLEntities(card.title) || "İsimsiz içerik"}
              </p>
              <p className="truncate text-xs text-fg-subtle">
                {(PLATFORMS[card.platform] || PLATFORMS.other).name}
                {card.category ? ` · ${card.category}` : ""}
              </p>
            </button>
            <button
              onClick={() => remind(card)}
              disabled={added[card.id]}
              className="nm-btn-secondary shrink-0 px-2.5 py-1 text-xs"
              title="Yarın hatırlat"
            >
              {added[card.id] ? <Check className="h-3.5 w-3.5 text-success" /> : <Bell className="h-3.5 w-3.5" />}
              {added[card.id] ? "Eklendi" : "Hatırlat"}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
};
