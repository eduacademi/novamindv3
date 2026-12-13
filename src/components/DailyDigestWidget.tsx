import React, { useMemo, useState } from "react";
import { BookOpen, ChevronLeft, ChevronRight, Repeat2 } from "lucide-react";
import { Card } from "../types";
import { PLATFORMS } from "../lib/platformHelper";
import { decodeHTMLEntities } from "../lib/textHelper";
import { pickDailyCards } from "../lib/digest";
import { cn } from "../lib/utils";

interface DailyDigestWidgetProps {
  cards: Card[];
  onOpenReader: (card: Card) => void;
}

export const DailyDigestWidget: React.FC<DailyDigestWidgetProps> = ({ cards, onOpenReader }) => {
  const digest = useMemo(() => pickDailyCards(cards, 3), [cards]);
  const [index, setIndex] = useState(0);
  if (digest.length === 0) return null;

  const card = digest[Math.min(index, digest.length - 1)];
  const platform = PLATFORMS[card.platform] || PLATFORMS.other;
  const go = (d: number) => setIndex((i) => (i + d + digest.length) % digest.length);

  return (
    <section className="nm-card overflow-hidden">
      <div className="flex items-center justify-between border-b border-border px-5 py-3">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary-soft text-primary">
            <Repeat2 className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-fg">Günün tekrarı</h3>
            <p className="text-xs text-fg-subtle">Unutmadan önce yeniden göz at · {index + 1}/{digest.length}</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => go(-1)} className="nm-btn-ghost h-8 w-8 px-0" aria-label="Önceki">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button onClick={() => go(1)} className="nm-btn-ghost h-8 w-8 px-0" aria-label="Sonraki">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-xs text-fg-subtle">
            <span className="font-medium text-fg-muted">{platform.name}</span>
            {card.category && (
              <>
                <span aria-hidden>·</span>
                <span>{card.category}</span>
              </>
            )}
          </div>
          <h4 className="mt-1 line-clamp-1 text-base font-semibold text-fg">
            {decodeHTMLEntities(card.title) || "İsimsiz içerik"}
          </h4>
          <p className="mt-1 line-clamp-2 text-sm text-fg-muted">
            {decodeHTMLEntities(card.note) || decodeHTMLEntities(card.description) || "Bu içerik için not eklenmemiş."}
          </p>
        </div>
        <div className="flex items-center gap-3 sm:flex-col sm:items-end">
          <button onClick={() => onOpenReader(card)} className="nm-btn-primary">
            <BookOpen className="h-4 w-4" /> Oku ve incele
          </button>
          <div className="flex gap-1.5">
            {digest.map((d, i) => (
              <button
                key={d.id}
                onClick={() => setIndex(i)}
                aria-label={`${i + 1}. kart`}
                className={cn("h-1.5 rounded-full transition-all cursor-pointer", i === index ? "w-5 bg-primary" : "w-1.5 bg-border-strong")}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
