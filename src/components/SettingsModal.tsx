import React, { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X, KeyRound, Monitor, Moon, Sun, Puzzle, Copy, Check, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { ThemePreference } from "../hooks/useTheme";
import { apiJson, BYOK_STORAGE_KEY } from "../lib/api";
import { cn } from "../lib/utils";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  themePreference: ThemePreference;
  onChangeTheme: (t: ThemePreference) => void;
  isSignedIn: boolean;
}

const THEMES: { id: ThemePreference; label: string; icon: React.ElementType }[] = [
  { id: "light", label: "Açık", icon: Sun },
  { id: "dark", label: "Koyu", icon: Moon },
  { id: "system", label: "Sistem", icon: Monitor },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, themePreference, onChangeTheme, isSignedIn }) => {
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [extToken, setExtToken] = useState<string | null>(null);
  const [isIssuing, setIsIssuing] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setApiKey(localStorage.getItem(BYOK_STORAGE_KEY) || "");
      setExtToken(null);
      setCopied(false);
    }
  }, [isOpen]);

  const saveKey = () => {
    const v = apiKey.trim();
    if (v) localStorage.setItem(BYOK_STORAGE_KEY, v);
    else localStorage.removeItem(BYOK_STORAGE_KEY);
    toast.success(v ? "Gemini API anahtarın kaydedildi." : "Kişisel API anahtarı kaldırıldı.");
  };

  const issueExtensionToken = async () => {
    setIsIssuing(true);
    try {
      const { token } = await apiJson<{ token: string }>("/api/extension/token", { method: "POST" });
      setExtToken(token);
    } catch (e: any) {
      toast.error(e?.message || "Eklenti anahtarı oluşturulamadı.");
    } finally {
      setIsIssuing(false);
    }
  };

  const copyToken = async () => {
    if (!extToken) return;
    await navigator.clipboard.writeText(extToken);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <Dialog.Root open={isOpen} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 flex max-h-[90vh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-pop data-[state=open]:animate-in data-[state=open]:fade-in data-[state=open]:zoom-in-95">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <div>
              <Dialog.Title className="text-base font-semibold text-fg">Ayarlar</Dialog.Title>
              <Dialog.Description className="text-xs text-fg-subtle">Görünüm, AI ve entegrasyon tercihlerin.</Dialog.Description>
            </div>
            <Dialog.Close className="rounded-md p-1.5 text-fg-subtle hover:bg-muted hover:text-fg cursor-pointer" aria-label="Kapat">
              <X className="h-4 w-4" />
            </Dialog.Close>
          </div>

          <div className="space-y-6 overflow-y-auto px-5 py-5">
            <section>
              <h3 className="text-sm font-medium text-fg">Görünüm</h3>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {THEMES.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => onChangeTheme(t.id)}
                    className={cn(
                      "flex flex-col items-center gap-1.5 rounded-lg border px-3 py-3 text-xs font-medium transition-colors cursor-pointer",
                      themePreference === t.id
                        ? "border-primary bg-primary-soft text-primary-soft-fg"
                        : "border-border text-fg-muted hover:bg-muted"
                    )}
                  >
                    <t.icon className="h-4 w-4" />
                    {t.label}
                  </button>
                ))}
              </div>
            </section>

            <section>
              <h3 className="flex items-center gap-2 text-sm font-medium text-fg">
                <KeyRound className="h-4 w-4 text-fg-subtle" /> Kişisel Gemini API anahtarı
                <span className="rounded bg-muted px-1.5 text-[10px] font-medium text-fg-subtle">İsteğe bağlı</span>
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-fg-muted">
                Kendi anahtarını eklersen AI özellikleri plan limitlerine takılmadan senin kotandan çalışır. Anahtar
                yalnızca bu tarayıcıda saklanır.{" "}
                <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" className="text-primary hover:underline">
                  Anahtar al
                </a>
              </p>
              <div className="mt-2 flex gap-2">
                <div className="relative flex-1">
                  <input
                    type={showKey ? "text" : "password"}
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="AIza…"
                    autoComplete="off"
                    spellCheck={false}
                    className="nm-input pr-9 font-mono text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((v) => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-fg-subtle hover:text-fg cursor-pointer"
                    aria-label={showKey ? "Gizle" : "Göster"}
                  >
                    {showKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>
                <button onClick={saveKey} className="nm-btn-primary">
                  Kaydet
                </button>
              </div>
            </section>

            <section>
              <h3 className="flex items-center gap-2 text-sm font-medium text-fg">
                <Puzzle className="h-4 w-4 text-fg-subtle" /> Tarayıcı eklentisi
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-fg-muted">
                Chrome eklentisini hesabına bağlamak için kişisel bir anahtar oluştur ve eklentinin ayarlarına yapıştır.
                Anahtar yalnızca bir kez gösterilir.
              </p>
              <p className="mt-2 text-xs text-fg-muted">
                Eklentideki adres: <code className="nm-kbd font-mono">{window.location.origin}</code>
              </p>
              {extToken ? (
                <div className="mt-2 flex gap-2">
                  <input readOnly value={extToken} className="nm-input font-mono text-xs" onFocus={(e) => e.target.select()} />
                  <button onClick={copyToken} className="nm-btn-secondary">
                    {copied ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
                    {copied ? "Kopyalandı" : "Kopyala"}
                  </button>
                </div>
              ) : (
                <button
                  onClick={issueExtensionToken}
                  disabled={!isSignedIn || isIssuing}
                  className="nm-btn-secondary mt-2"
                  title={!isSignedIn ? "Önce giriş yapın" : undefined}
                >
                  {isIssuing ? "Oluşturuluyor…" : "Eklenti anahtarı oluştur"}
                </button>
              )}
              {!isSignedIn && <p className="mt-1.5 text-xs text-fg-subtle">Bu özellik için giriş yapmalısın.</p>}
            </section>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
