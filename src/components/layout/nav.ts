import { CalendarCheck, Library, Network, Sparkles, LucideIcon } from "lucide-react";
import { AppView } from "../../types";

export const NAV_ITEMS: { id: AppView; label: string; short: string; icon: LucideIcon }[] = [
  { id: "today", label: "Bugün", short: "Bugün", icon: CalendarCheck },
  { id: "library", label: "Kütüphane", short: "Kütüphane", icon: Library },
  { id: "mindmap", label: "Bilgi Haritası", short: "Harita", icon: Network },
  { id: "ideas", label: "Fikir Üretici", short: "Fikirler", icon: Sparkles },
];
