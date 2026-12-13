import React, { useEffect } from "react";
import { Command } from "cmdk";
import { Search, Plus, Network, Sparkles, CreditCard, Bookmark, X } from "lucide-react";
import { Card } from "../types";

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  cards: Card[];
  onSelectCard: (card: Card) => void;
  onOpenAddModal: () => void;
  onSwitchTab: (tab: "today" | "library" | "mindmap" | "ideas") => void;
  onOpenPricingModal: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  cards,
  onSelectCard,
  onOpenAddModal,
  onSwitchTab,
  onOpenPricingModal,
}) => {
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        if (isOpen) onClose();
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/50 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-xl bg-surface border border-border/80 rounded-2xl shadow-pop overflow-hidden text-fg flex flex-col">
        <Command label="NovaMind Hızlı Komut Paleti" className="w-full">
          <div className="flex items-center px-4 border-b border-border bg-background/40">
            <Search className="w-4 h-4 text-primary-soft-fg shrink-0 mr-3" />
            <Command.Input
              autoFocus
              placeholder="Komut veya kütüphanede ara... (ör: Yapay zeka, YouTube, #tag)"
              className="w-full py-4 bg-transparent text-sm text-fg placeholder-fg-subtle focus:outline-none"
            />
            <button
              onClick={onClose}
              className="p-1 text-fg-subtle hover:text-fg rounded-lg hover:bg-muted transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <Command.List className="max-h-[380px] overflow-y-auto p-2 space-y-2 text-xs">
            <Command.Empty className="py-8 text-center text-fg-subtle">
              Eşleşen komut veya içerik bulunamadı.
            </Command.Empty>

            <Command.Group heading="HIZLI EYLEMLER" className="text-[10px] font-bold text-fg-subtle px-2 py-1 tracking-wider">
              <Command.Item
                onSelect={() => {
                  onOpenAddModal();
                  onClose();
                }}
                className="flex items-center space-x-3 px-3 py-2.5 rounded-xl cursor-pointer hover:bg-muted transition-colors aria-selected:bg-primary aria-selected:text-white"
              >
                <Plus className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="font-semibold text-sm">Yeni bağlantı veya not ekle</span>
              </Command.Item>

              <Command.Item
                onSelect={() => {
                  onSwitchTab("mindmap");
                  onClose();
                }}
                className="flex items-center space-x-3 px-3 py-2.5 rounded-xl cursor-pointer hover:bg-muted transition-colors aria-selected:bg-primary aria-selected:text-white"
              >
                <Network className="w-4 h-4 text-primary-soft-fg shrink-0" />
                <span className="font-semibold text-sm">Bilgi Haritası’na git</span>
              </Command.Item>

              <Command.Item
                onSelect={() => {
                  onSwitchTab("ideas");
                  onClose();
                }}
                className="flex items-center space-x-3 px-3 py-2.5 rounded-xl cursor-pointer hover:bg-muted transition-colors aria-selected:bg-primary aria-selected:text-white"
              >
                <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="font-semibold text-sm">Fikir Üretici’yi aç</span>
              </Command.Item>

              <Command.Item
                onSelect={() => {
                  onOpenPricingModal();
                  onClose();
                }}
                className="flex items-center space-x-3 px-3 py-2.5 rounded-xl cursor-pointer hover:bg-muted transition-colors aria-selected:bg-primary aria-selected:text-white"
              >
                <CreditCard className="w-4 h-4 text-primary-soft-fg shrink-0" />
                <span className="font-semibold text-sm">Planı yükselt</span>
              </Command.Item>
            </Command.Group>

            <Command.Separator className="my-1 border-t border-border" />

            <Command.Group heading="KÜTÜPHANEDEKİ KARTLAR" className="text-[10px] font-bold text-fg-subtle px-2 py-1 tracking-wider">
              {cards.slice(0, 10).map((card) => (
                <Command.Item
                  key={card.id}
                  value={`${card.title || ""} ${card.note || ""} ${card.category || ""} ${card.platform || ""}`}
                  onSelect={() => {
                    onSelectCard(card);
                    onClose();
                  }}
                  className="flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer hover:bg-muted transition-colors aria-selected:bg-primary aria-selected:text-white group"
                >
                  <div className="flex items-center space-x-3 min-w-0 pr-2">
                    <Bookmark className="w-4 h-4 text-primary-soft-fg shrink-0" />
                    <div className="truncate">
                      <span className="font-semibold text-xs block text-fg group-aria-selected:text-white truncate">
                        {card.title || "İsimsiz Kart"}
                      </span>
                      {card.note && (
                        <span className="text-[11px] text-fg-muted group-aria-selected:text-primary-soft-fg truncate block">
                          {card.note}
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-muted text-fg-muted border border-border shrink-0">
                    {card.platform}
                  </span>
                </Command.Item>
              ))}
            </Command.Group>
          </Command.List>

          <div className="px-4 py-2 bg-background/60 border-t border-border flex items-center justify-between text-[11px] text-fg-subtle">
            <span>Yön tuşlarıyla gezin, Enter ile seçin</span>
            <kbd className="px-1.5 py-0.5 bg-surface border border-border rounded font-mono text-[10px]">
              ESC ile Kapat
            </kbd>
          </div>
        </Command>
      </div>
    </div>
  );
};
