import React from "react";
import { Plus } from "lucide-react";
import { AppView } from "../../types";
import { cn } from "../../lib/utils";
import { NAV_ITEMS } from "./nav";

export function MobileNav({ view, onNavigate, onAdd }: { view: AppView; onNavigate: (v: AppView) => void; onAdd: () => void }) {
  const left = NAV_ITEMS.slice(0, 2);
  const right = NAV_ITEMS.slice(2);
  const Item = ({ item }: { item: (typeof NAV_ITEMS)[number] }) => {
    const active = view === item.id;
    return (
      <button
        onClick={() => onNavigate(item.id)}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-medium cursor-pointer",
          active ? "text-primary" : "text-fg-subtle"
        )}
      >
        <item.icon className="h-5 w-5" />
        {item.short}
      </button>
    );
  };
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 flex items-stretch border-t border-border bg-surface/95 backdrop-blur lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      aria-label="Ana menü"
    >
      {left.map((i) => (
        <Item key={i.id} item={i} />
      ))}
      <div className="flex flex-1 items-center justify-center">
        <button
          onClick={onAdd}
          className="-mt-5 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-white shadow-pop cursor-pointer"
          aria-label="Kart ekle"
        >
          <Plus className="h-6 w-6" />
        </button>
      </div>
      {right.map((i) => (
        <Item key={i.id} item={i} />
      ))}
    </nav>
  );
}
