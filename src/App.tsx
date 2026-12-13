import React, { useState, useEffect, useCallback, useMemo, lazy, Suspense } from "react";
import { User } from "firebase/auth";
import { Toaster, toast } from "sonner";
import { Library, X } from "lucide-react";
import { CardGrid } from "./components/CardGrid";
import { RemindersWidget } from "./components/RemindersWidget";
import { WeeklyDigestWidget } from "./components/WeeklyDigestWidget";
import { DailyDigestWidget } from "./components/DailyDigestWidget";
import { AddCardModal } from "./components/AddCardModal";
import { PreviewModal } from "./components/PreviewModal";
import { PwaShareNotice } from "./components/PwaShareNotice";
import { SettingsModal } from "./components/SettingsModal";
import { PricingModal } from "./components/Subscription/PricingModal";
import { CommandPalette } from "./components/CommandPalette";
import { ReaderModeModal } from "./components/ReaderModeModal";
import { AuthModal } from "./components/AuthModal";
import { UserDashboardModal } from "./components/UserDashboardModal";
import { ChatWidget } from "./components/ChatWidget";
import { FocusOnboarding } from "./components/FocusOnboarding";
import { ExportCollectionModal } from "./components/ExportCollectionModal";
import { Sidebar } from "./components/layout/Sidebar";
import { Topbar } from "./components/layout/Topbar";
import { MobileNav } from "./components/layout/MobileNav";
import { NAV_ITEMS } from "./components/layout/nav";
import { useSubscription } from "./hooks/useSubscription";
import { useTheme } from "./hooks/useTheme";
import { AppView, Card, Project, ReminderItem, UserFocus } from "./types";
import {
  getCards,
  saveCards,
  getReminders,
  saveReminders,
  getProjects,
  getUserFocus,
  saveProjects,
  saveUserFocus,
  clearLocalUserData,
  isSampleId,
} from "./lib/storage";
import {
  initFirebaseAuth,
  logoutFirebase,
  subscribeCards,
  subscribeReminders,
  subscribeProjects,
  syncCardToFirestore,
  syncAllCardsToFirestore,
  deleteCardFromFirestore,
  syncReminderToFirestore,
  syncAllRemindersToFirestore,
  deleteReminderFromFirestore,
  syncProjectToFirestore,
  syncAllProjectsToFirestore,
  deleteProjectFromFirestore,
} from "./lib/firebase";
import { apiJson } from "./lib/api";

// Heavy, tab-only views are code-split.
const MindMapViewer = lazy(() => import("./components/MindMapViewer").then((m) => ({ default: m.MindMapViewer })));
const IdeaGenerator = lazy(() => import("./components/IdeaGenerator").then((m) => ({ default: m.IdeaGenerator })));
const AdminDashboardModal = lazy(() =>
  import("./components/AdminDashboardModal").then((m) => ({ default: m.AdminDashboardModal }))
);

const VIEW_STORAGE_KEY = "novamind_view";
const newId = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [cards, setCardsState] = useState<Card[]>(getCards);
  const [reminders, setRemindersState] = useState<ReminderItem[]>(getReminders);
  const [projects, setProjectsState] = useState<Project[]>(getProjects);
  const [userFocus, setUserFocus] = useState<UserFocus | null>(getUserFocus);
  const [view, setView] = useState<AppView>(() => (localStorage.getItem(VIEW_STORAGE_KEY) as AppView) || "library");
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedCardIds, setSelectedCardIds] = useState<string[]>([]);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [previewCard, setPreviewCard] = useState<Card | null>(null);
  const [readerCard, setReaderCard] = useState<Card | null>(null);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isUserDashboardOpen, setIsUserDashboardOpen] = useState(false);
  const [isAdminDashboardOpen, setIsAdminDashboardOpen] = useState(false);
  const [isChatWidgetOpen, setIsChatWidgetOpen] = useState(false);
  const [isPwaInfoOpen, setIsPwaInfoOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [initialShareUrl, setInitialShareUrl] = useState("");
  const [initialShareTitle, setInitialShareTitle] = useState("");

  const theme = useTheme();
  const { subscription, isPricingModalOpen, setIsPricingModalOpen, initiateCheckout, isLoading, refreshSubscription } =
    useSubscription(currentUser);

  const uid = currentUser?.uid || null;

  // ---- State setters that persist locally (functional, no stale closures) ----
  const setCards = useCallback((updater: (prev: Card[]) => Card[]) => {
    setCardsState((prev) => {
      const next = updater(prev);
      saveCards(next);
      return next;
    });
  }, []);
  const setReminders = useCallback((updater: (prev: ReminderItem[]) => ReminderItem[]) => {
    setRemindersState((prev) => {
      const next = updater(prev);
      saveReminders(next);
      return next;
    });
  }, []);
  const setProjects = useCallback((updater: (prev: Project[]) => Project[]) => {
    setProjectsState((prev) => {
      const next = updater(prev);
      saveProjects(next);
      return next;
    });
  }, []);

  const navigate = useCallback((next: AppView) => {
    setView(next);
    localStorage.setItem(VIEW_STORAGE_KEY, next);
    window.scrollTo({ top: 0 });
  }, []);

  // ---- Global shortcuts ----
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsCommandPaletteOpen((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // ---- Auth ----
  useEffect(() => initFirebaseAuth(setCurrentUser), []);

  useEffect(() => {
    if (!uid) {
      setIsAdmin(false);
      return;
    }
    apiJson<{ isAdmin: boolean }>("/api/me")
      .then((me) => setIsAdmin(!!me.isAdmin))
      .catch(() => setIsAdmin(false));
  }, [uid]);

  // ---- Real-time cloud sync, scoped by user ----
  useEffect(() => {
    if (!uid) return;
    const realOnly = <T extends { id: string }>(items: T[]) => items.filter((i) => !isSampleId(i.id));

    const unsubCards = subscribeCards(uid, (remote) => {
      if (remote.length > 0) {
        setCards(() => remote);
      } else {
        const local = realOnly(getCards());
        if (local.length > 0) syncAllCardsToFirestore(uid, local);
      }
    });
    const unsubReminders = subscribeReminders(uid, (remote) => {
      if (remote.length > 0) {
        setReminders(() => remote);
      } else {
        const local = realOnly(getReminders());
        if (local.length > 0) syncAllRemindersToFirestore(uid, local);
      }
    });
    const unsubProjects = subscribeProjects(uid, (remote) => {
      if (remote.length > 0) {
        setProjects(() => remote);
      } else {
        const local = getProjects();
        if (local.length > 0) syncAllProjectsToFirestore(uid, local);
      }
    });
    return () => {
      unsubCards();
      unsubReminders();
      unsubProjects();
    };
  }, [uid, setCards, setReminders, setProjects]);

  // ---- Card CRUD ----
  const handleSaveCard = useCallback(
    (newCard: Card | Card[]) => {
      const items = Array.isArray(newCard) ? newCard : [newCard];
      setCards((prev) => {
        const ids = new Set(items.map((c) => c.id));
        return [...items, ...prev.filter((c) => !ids.has(c.id))];
      });
      if (uid) items.forEach((c) => syncCardToFirestore(uid, c));
    },
    [setCards, uid]
  );

  const handleUpdateCard = useCallback(
    (updated: Card) => {
      setCards((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      if (uid) syncCardToFirestore(uid, updated);
    },
    [setCards, uid]
  );

  const handleDeleteCard = useCallback(
    (id: string) => {
      setCards((prev) => prev.filter((c) => c.id !== id));
      setSelectedCardIds((prev) => prev.filter((s) => s !== id));
      if (uid) deleteCardFromFirestore(uid, id);
    },
    [setCards, uid]
  );

  const handleBulkDeleteCards = useCallback(
    (ids: string[]) => {
      const set = new Set(ids);
      setCards((prev) => prev.filter((c) => !set.has(c.id)));
      setSelectedCardIds([]);
      if (uid) ids.forEach((id) => deleteCardFromFirestore(uid, id));
      toast.success(`${ids.length} kart silindi.`);
    },
    [setCards, uid]
  );

  // ---- Browser extension inbox (signed-in users only, while tab is visible) ----
  useEffect(() => {
    if (!uid) return;
    let cancelled = false;
    const poll = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const { items } = await apiJson<{ items: Card[] }>("/api/extension/pop");
        if (!cancelled && items?.length) {
          handleSaveCard(items);
          toast.success(`Tarayıcı eklentisinden ${items.length} yeni bağlantı eklendi.`);
        }
      } catch {
        /* background polling: ignore */
      }
    };
    poll();
    const interval = setInterval(poll, 20000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [uid, handleSaveCard]);

  // ---- URL params: PWA share target & checkout result ----
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sharedUrl = params.get("url") || params.get("text") || "";
    if (sharedUrl.startsWith("http")) {
      setInitialShareUrl(sharedUrl);
      setInitialShareTitle(params.get("title") || "");
      setIsAddModalOpen(true);
    }
    if (params.get("checkout") === "success") {
      toast.success("Ödemeniz alındı, paketiniz aktif edildi. Teşekkürler!");
    }
    if (params.toString()) window.history.replaceState({}, document.title, window.location.pathname);
  }, []);

  useEffect(() => {
    if (uid) refreshSubscription();
  }, [uid, refreshSubscription]);

  const refreshData = () => {
    setCardsState(getCards());
    setRemindersState(getReminders());
    setProjectsState(getProjects());
  };

  const handleLogout = async () => {
    await logoutFirebase();
    clearLocalUserData();
    setCardsState([]);
    setRemindersState([]);
    setProjectsState([]);
    setSelectedProjectId(null);
    setSelectedCardIds([]);
    toast.info("Oturum kapatıldı.");
  };

  // ---- Reminders ----
  const handleAddReminder = (item: Omit<ReminderItem, "id" | "created_at">) => {
    const newItem: ReminderItem = { ...item, id: newId("rem"), created_at: Date.now() };
    setReminders((prev) => [newItem, ...prev]);
    if (uid) syncReminderToFirestore(uid, newItem);
  };

  const handleToggleReminderCheck = (id: string) => {
    let target: ReminderItem | undefined;
    setReminders((prev) =>
      prev.map((i) => {
        if (i.id !== id) return i;
        target = { ...i, is_completed: !i.is_completed };
        return target;
      })
    );
    if (uid && target) syncReminderToFirestore(uid, target);
  };

  const handleDeleteReminder = (id: string) => {
    setReminders((prev) => prev.filter((i) => i.id !== id));
    if (uid) deleteReminderFromFirestore(uid, id);
  };

  const handleClearCompletedReminders = () => {
    const completed = reminders.filter((i) => i.is_completed);
    if (uid) completed.forEach((c) => deleteReminderFromFirestore(uid, c.id));
    setReminders((prev) => prev.filter((i) => !i.is_completed));
  };

  // ---- Selection ----
  const handleToggleSelectCard = (id: string) =>
    setSelectedCardIds((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));

  // ---- Projects ----
  const handleChooseFocus = (focus: UserFocus) => {
    saveUserFocus(focus);
    setUserFocus(focus);
    navigate("library");
    toast.success(focus === "creator" ? "Üretici çalışma alanın hazır." : "Araştırma çalışma alanın hazır.");
  };

  const handleCreateProject = (input: Pick<Project, "title" | "description" | "focus">) => {
    const project: Project = { id: newId("project"), ...input, created_at: Date.now() };
    setProjects((prev) => [project, ...prev]);
    if (uid) syncProjectToFirestore(uid, project);
    setSelectedProjectId(project.id);
    toast.success(`“${project.title}” projesi oluşturuldu.`);
  };

  const handleDeleteProject = (projectId: string) => {
    const project = projects.find((p) => p.id === projectId);
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
    if (uid) deleteProjectFromFirestore(uid, projectId);
    if (selectedProjectId === projectId) setSelectedProjectId(null);
    toast.info(`“${project?.title || "Proje"}” silindi. Kaynakların kütüphanende kalır.`);
  };

  const selectedProject = projects.find((p) => p.id === selectedProjectId) || null;
  const cardsCountByProject = useMemo(
    () =>
      cards.reduce<Record<string, number>>((acc, card) => {
        card.projectIds?.forEach((pid) => (acc[pid] = (acc[pid] || 0) + 1));
        return acc;
      }, {}),
    [cards]
  );
  const openReminders = reminders.filter((r) => !r.is_completed).length;

  const openAddModal = () => {
    setInitialShareUrl("");
    setInitialShareTitle("");
    setIsAddModalOpen(true);
  };

  const viewTitle = NAV_ITEMS.find((n) => n.id === view)?.label || "";
  const isSignedIn = !!currentUser && !currentUser.isAnonymous;
  const viewFallback = (
    <div className="flex h-[60vh] items-center justify-center text-sm text-fg-subtle">Yükleniyor…</div>
  );

  return (
    <div className="min-h-screen bg-background text-fg">
      <Toaster position="bottom-right" theme={theme.isDark ? "dark" : "light"} richColors closeButton />

      {!userFocus && <FocusOnboarding onChoose={handleChooseFocus} />}

      <Sidebar
        view={view}
        onNavigate={navigate}
        counts={{ library: cards.length, today: openReminders }}
        projects={projects}
        cardsCountByProject={cardsCountByProject}
        selectedProjectId={selectedProjectId}
        defaultFocus={userFocus}
        onSelectProject={setSelectedProjectId}
        onCreateProject={handleCreateProject}
        onDeleteProject={handleDeleteProject}
        plan={subscription?.plan || "free"}
        onOpenPricing={() => setIsPricingModalOpen(true)}
      />

      <div className="flex min-h-screen flex-col lg:pl-60">
        <Topbar
          title={viewTitle}
          currentUser={currentUser}
          isAdmin={isAdmin}
          isDark={theme.isDark}
          onToggleTheme={theme.toggle}
          onOpenAddModal={openAddModal}
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
          onOpenChat={() => setIsChatWidgetOpen((p) => !p)}
          onOpenAuthModal={() => setIsAuthModalOpen(true)}
          onOpenUserDashboard={() => setIsUserDashboardOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onOpenPricing={() => setIsPricingModalOpen(true)}
          onOpenPwaInfo={() => setIsPwaInfoOpen(true)}
          onOpenAdminDashboard={() => setIsAdminDashboardOpen(true)}
          onRefreshData={refreshData}
          onLogout={handleLogout}
        />

        <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-12">
          {!isSignedIn && cards.some((c) => isSampleId(c.id)) && view === "library" && (
            <GuestBanner onSignIn={() => setIsAuthModalOpen(true)} />
          )}

          {view === "today" && (
            <div className="space-y-6">
              <PageHeader
                title={greeting(currentUser)}
                description="Bugün tekrar göz atman gereken kaynaklar ve yaklaşan hatırlatmaların."
              />
              <DailyDigestWidget cards={cards} onOpenReader={setReaderCard} />
              <div className="grid gap-6 xl:grid-cols-5">
                <div className="xl:col-span-3">
                  <RemindersWidget
                    reminders={reminders}
                    onAddReminder={handleAddReminder}
                    onToggleCheck={handleToggleReminderCheck}
                    onDeleteReminder={handleDeleteReminder}
                    onClearCompleted={handleClearCompletedReminders}
                  />
                </div>
                <div className="xl:col-span-2">
                  <WeeklyDigestWidget cards={cards} onOpenPreview={setPreviewCard} onAddReminder={handleAddReminder} />
                </div>
              </div>
            </div>
          )}

          {view === "library" && (
            <div className="space-y-5">
              <PageHeader
                title={selectedProject ? selectedProject.title : "Kütüphane"}
                description={
                  selectedProject
                    ? selectedProject.description || `${cardsCountByProject[selectedProject.id] || 0} kaynak bu projede.`
                    : "Kaydettiğin tüm videolar, makaleler ve notlar tek yerde."
                }
                icon={<Library className="h-5 w-5" />}
                actions={
                  <>
                    {selectedProject && (
                      <button onClick={() => setSelectedProjectId(null)} className="nm-btn-secondary">
                        <X className="h-4 w-4" /> Filtreyi kaldır
                      </button>
                    )}
                  </>
                }
              />
              <CardGrid
                cards={cards}
                selectedCardIds={selectedCardIds}
                onToggleSelectCard={handleToggleSelectCard}
                onClearSelection={() => setSelectedCardIds([])}
                onSelectAll={() => setSelectedCardIds(cards.map((c) => c.id))}
                onUpdateCard={handleUpdateCard}
                onDeleteCard={handleDeleteCard}
                onBulkDeleteCards={handleBulkDeleteCards}
                onGenerateMindMapForSelected={() => navigate("mindmap")}
                onCombineSelectedForIdeas={() => navigate("ideas")}
                onOpenAddModal={openAddModal}
                onOpenPreview={setPreviewCard}
                onOpenExportModal={() => setIsExportModalOpen(true)}
                selectedProjectId={selectedProjectId}
                selectedProjectName={null}
                onClearProjectFilter={() => setSelectedProjectId(null)}
              />
            </div>
          )}

          {view === "mindmap" && (
            <Suspense fallback={viewFallback}>
              <MindMapViewer
                cards={cards}
                selectedCardIds={selectedCardIds}
                onClearSelectedCards={() => setSelectedCardIds([])}
                onOpenPreview={setPreviewCard}
                onOpenReader={setReaderCard}
              />
            </Suspense>
          )}

          {view === "ideas" && (
            <Suspense fallback={viewFallback}>
              <IdeaGenerator cards={cards} selectedCardIds={selectedCardIds} />
            </Suspense>
          )}
        </main>

        <footer className="hidden border-t border-border px-8 py-4 text-xs text-fg-subtle lg:flex lg:items-center lg:justify-between">
          <span>© {new Date().getFullYear()} NovaMind</span>
          <span>{isSignedIn ? "Verilerin hesabınla senkronize ediliyor." : "Misafir modu: verilerin bu cihazda saklanıyor."}</span>
        </footer>
      </div>

      <MobileNav view={view} onNavigate={navigate} onAdd={openAddModal} />

      {/* ---- Overlays ---- */}
      <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
      <UserDashboardModal
        isOpen={isUserDashboardOpen}
        onClose={() => setIsUserDashboardOpen(false)}
        currentUser={currentUser}
        subscription={subscription}
        cards={cards}
        reminders={reminders}
        onOpenPricingModal={() => setIsPricingModalOpen(true)}
        onRefreshData={refreshData}
      />
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        cards={cards}
        onSelectCard={setReaderCard}
        onOpenAddModal={openAddModal}
        onSwitchTab={(tab) => navigate(tab)}
        onOpenPricingModal={() => setIsPricingModalOpen(true)}
      />
      <ReaderModeModal card={readerCard} onClose={() => setReaderCard(null)} />
      <AddCardModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSave={handleSaveCard}
        existingCards={cards}
        initialUrl={initialShareUrl}
        initialTitle={initialShareTitle}
        userFocus={userFocus}
        activeProject={selectedProject}
      />
      <PwaShareNotice
        isOpen={isPwaInfoOpen}
        onClose={() => setIsPwaInfoOpen(false)}
        onTestShareLink={(url) => {
          setInitialShareUrl(url);
          setInitialShareTitle("");
          setIsAddModalOpen(true);
        }}
      />
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        themePreference={theme.preference}
        onChangeTheme={theme.setTheme}
        isSignedIn={isSignedIn}
      />
      <ExportCollectionModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        cards={cards}
        selectedCardIds={selectedCardIds}
      />
      <PreviewModal
        card={previewCard}
        isOpen={!!previewCard}
        onClose={() => setPreviewCard(null)}
        onUpdateCard={(c) => {
          handleUpdateCard(c);
          setPreviewCard(c);
        }}
        onDeleteCard={(id) => {
          handleDeleteCard(id);
          setPreviewCard(null);
        }}
      />
      <PricingModal
        isOpen={isPricingModalOpen}
        onClose={() => setIsPricingModalOpen(false)}
        currentPlan={subscription?.plan || "free"}
        onSelectPlan={(plan, period) => {
          if (!isSignedIn) {
            setIsPricingModalOpen(false);
            setIsAuthModalOpen(true);
            toast.info("Paket satın almak için önce giriş yapın.");
            return;
          }
          initiateCheckout(plan, period);
        }}
        isLoading={isLoading}
      />
      <ChatWidget cards={cards} isOpen={isChatWidgetOpen} onClose={() => setIsChatWidgetOpen(false)} />
      {isAdmin && isAdminDashboardOpen && (
        <Suspense fallback={null}>
          <AdminDashboardModal isOpen onClose={() => setIsAdminDashboardOpen(false)} />
        </Suspense>
      )}
    </div>
  );
}

function greeting(user: User | null) {
  const h = new Date().getHours();
  const base = h < 6 ? "İyi geceler" : h < 12 ? "Günaydın" : h < 18 ? "İyi günler" : "İyi akşamlar";
  const name = user && !user.isAnonymous ? user.displayName?.split(" ")[0] : null;
  return name ? `${base}, ${name}` : base;
}

function PageHeader({
  title,
  description,
  icon,
  actions,
}: {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight text-fg sm:text-2xl">
          {icon && <span className="text-fg-subtle">{icon}</span>}
          <span className="truncate">{title}</span>
        </h2>
        {description && <p className="mt-1 text-sm text-fg-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}

function GuestBanner({ onSignIn }: { onSignIn: () => void }) {
  return (
    <div className="mb-5 flex flex-col gap-3 rounded-xl border border-primary/25 bg-primary-soft px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-primary-soft-fg">
        <span className="font-semibold">Örnek kartları görüyorsun.</span> Kendi kaynaklarını ekle; hesap açarsan
        tüm cihazlarında senkronize olur.
      </p>
      <button onClick={onSignIn} className="nm-btn-primary shrink-0 py-1.5 text-xs">
        Ücretsiz hesap oluştur
      </button>
    </div>
  );
}
