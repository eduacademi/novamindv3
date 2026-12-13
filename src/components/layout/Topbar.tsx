import React, { useRef } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  Plus,
  Search,
  Moon,
  Sun,
  MessageSquareText,
  User as UserIcon,
  Settings,
  CreditCard,
  Smartphone,
  Download,
  Upload,
  ShieldCheck,
  LogOut,
  LogIn,
} from "lucide-react";
import { User } from "firebase/auth";
import { toast } from "sonner";
import { exportBackupJSON, importBackupJSON } from "../../lib/storage";
import { Logo } from "./Logo";

interface TopbarProps {
  title: string;
  currentUser: User | null;
  isAdmin: boolean;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenAddModal: () => void;
  onOpenCommandPalette: () => void;
  onOpenChat: () => void;
  onOpenAuthModal: () => void;
  onOpenUserDashboard: () => void;
  onOpenSettings: () => void;
  onOpenPricing: () => void;
  onOpenPwaInfo: () => void;
  onOpenAdminDashboard: () => void;
  onRefreshData: () => void;
  onLogout: () => void;
}

const itemCls =
  "flex cursor-pointer select-none items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-fg outline-none data-[highlighted]:bg-muted";

export function Topbar(props: TopbarProps) {
  const { currentUser, isDark } = props;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isSignedIn = !!currentUser && !currentUser.isAnonymous;
  const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

  const handleExport = () => {
    const blob = new Blob([exportBackupJSON()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `NovaMind_Yedek_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Yedek dosyası indirildi.");
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = importBackupJSON(String(event.target?.result || ""));
      if (result.success) {
        toast.success(result.message);
        props.onRefreshData();
      } else toast.error(result.message);
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
        <div className="lg:hidden">
          <Logo />
        </div>
        <h1 className="hidden text-sm font-semibold text-fg lg:block">{props.title}</h1>

        <div className="flex flex-1 justify-end lg:justify-center">
          <button
            onClick={props.onOpenCommandPalette}
            className="flex h-9 items-center gap-2 rounded-lg border border-border bg-surface px-2.5 text-sm text-fg-subtle shadow-card transition-colors hover:border-border-strong cursor-pointer sm:w-72"
            aria-label="Ara"
          >
            <Search className="h-4 w-4" />
            <span className="hidden flex-1 text-left sm:inline">Kütüphanende ara…</span>
            <kbd className="nm-kbd hidden sm:inline-flex">{isMac ? "⌘" : "Ctrl"} K</kbd>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={props.onOpenChat}
            className="nm-btn-ghost hidden h-9 px-2.5 md:inline-flex"
            title="AI Asistan"
          >
            <MessageSquareText className="h-4 w-4" />
            <span className="hidden xl:inline">Asistan</span>
          </button>
          <button
            onClick={props.onToggleTheme}
            className="nm-btn-ghost h-9 w-9 px-0"
            title={isDark ? "Açık tema" : "Koyu tema"}
            aria-label="Temayı değiştir"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button onClick={props.onOpenAddModal} className="nm-btn-primary hidden h-9 sm:inline-flex">
            <Plus className="h-4 w-4" /> Ekle
          </button>

          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <button
                className="ml-1 flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-border bg-muted text-fg-muted transition-colors hover:border-border-strong cursor-pointer"
                aria-label="Hesap menüsü"
              >
                {isSignedIn && currentUser?.photoURL ? (
                  <img src={currentUser.photoURL} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
                ) : isSignedIn ? (
                  <span className="text-sm font-semibold text-fg">
                    {(currentUser?.displayName || currentUser?.email || "?").charAt(0).toUpperCase()}
                  </span>
                ) : (
                  <UserIcon className="h-4 w-4" />
                )}
              </button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content
                align="end"
                sideOffset={8}
                className="z-50 w-64 rounded-xl border border-border bg-surface p-1.5 shadow-pop animate-in fade-in zoom-in-95"
              >
                <div className="px-2.5 py-2">
                  {isSignedIn ? (
                    <>
                      <p className="truncate text-sm font-medium text-fg">{currentUser?.displayName || "Hesabım"}</p>
                      <p className="truncate text-xs text-fg-subtle">{currentUser?.email}</p>
                    </>
                  ) : (
                    <>
                      <p className="text-sm font-medium text-fg">Misafir modu</p>
                      <p className="text-xs text-fg-subtle">Verilerin sadece bu cihazda.</p>
                    </>
                  )}
                </div>
                <DropdownMenu.Separator className="my-1 h-px bg-border" />
                {isSignedIn ? (
                  <DropdownMenu.Item className={itemCls} onSelect={props.onOpenUserDashboard}>
                    <UserIcon className="h-4 w-4 text-fg-subtle" /> Hesabım
                  </DropdownMenu.Item>
                ) : (
                  <DropdownMenu.Item className={itemCls} onSelect={props.onOpenAuthModal}>
                    <LogIn className="h-4 w-4 text-fg-subtle" /> Giriş yap / Kayıt ol
                  </DropdownMenu.Item>
                )}
                <DropdownMenu.Item className={itemCls} onSelect={props.onOpenSettings}>
                  <Settings className="h-4 w-4 text-fg-subtle" /> Ayarlar
                </DropdownMenu.Item>
                <DropdownMenu.Item className={itemCls} onSelect={props.onOpenPricing}>
                  <CreditCard className="h-4 w-4 text-fg-subtle" /> Planlar ve faturalandırma
                </DropdownMenu.Item>
                <DropdownMenu.Item className={itemCls} onSelect={props.onOpenPwaInfo}>
                  <Smartphone className="h-4 w-4 text-fg-subtle" /> Mobil uygulama ve paylaşım
                </DropdownMenu.Item>
                <DropdownMenu.Separator className="my-1 h-px bg-border" />
                <DropdownMenu.Item className={itemCls} onSelect={handleExport}>
                  <Download className="h-4 w-4 text-fg-subtle" /> Yedeği indir (JSON)
                </DropdownMenu.Item>
                <DropdownMenu.Item className={itemCls} onSelect={() => fileInputRef.current?.click()}>
                  <Upload className="h-4 w-4 text-fg-subtle" /> Yedekten geri yükle
                </DropdownMenu.Item>
                {props.isAdmin && (
                  <>
                    <DropdownMenu.Separator className="my-1 h-px bg-border" />
                    <DropdownMenu.Item className={itemCls} onSelect={props.onOpenAdminDashboard}>
                      <ShieldCheck className="h-4 w-4 text-primary" /> Yönetim paneli
                    </DropdownMenu.Item>
                  </>
                )}
                {isSignedIn && (
                  <>
                    <DropdownMenu.Separator className="my-1 h-px bg-border" />
                    <DropdownMenu.Item className={`${itemCls} text-danger`} onSelect={props.onLogout}>
                      <LogOut className="h-4 w-4" /> Çıkış yap
                    </DropdownMenu.Item>
                  </>
                )}
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
          <input type="file" ref={fileInputRef} onChange={handleImportFile} accept=".json,application/json" className="hidden" />
        </div>
      </div>
    </header>
  );
}
