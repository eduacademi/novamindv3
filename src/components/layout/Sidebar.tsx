import React, { useState } from "react";
import { FolderPlus, Plus, Sparkles, Telescope, Trash2, Zap, Folder } from "lucide-react";
import { AppView, Project, UserFocus } from "../../types";
import { PlanType } from "../../../server/types/subscription";
import { cn } from "../../lib/utils";
import { NAV_ITEMS } from "./nav";
import { Logo } from "./Logo";

interface SidebarProps {
  view: AppView;
  onNavigate: (view: AppView) => void;
  counts: Partial<Record<AppView, number>>;
  projects: Project[];
  cardsCountByProject: Record<string, number>;
  selectedProjectId: string | null;
  defaultFocus: UserFocus | null;
  onSelectProject: (id: string | null) => void;
  onCreateProject: (input: Pick<Project, "title" | "description" | "focus">) => void;
  onDeleteProject: (id: string) => void;
  plan: PlanType;
  onOpenPricing: () => void;
}

export function Sidebar(props: SidebarProps) {
  const {
    view,
    onNavigate,
    counts,
    projects,
    cardsCountByProject,
    selectedProjectId,
    defaultFocus,
    onSelectProject,
    onCreateProject,
    onDeleteProject,
    plan,
    onOpenPricing,
  } = props;
  const [isCreating, setIsCreating] = useState(false);
  const [title, setTitle] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onCreateProject({ title: title.trim(), description: "", focus: defaultFocus || "creator" });
    setTitle("");
    setIsCreating(false);
    onNavigate("library");
  };

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-border bg-surface lg:flex">
      <div className="flex h-14 items-center px-4">
        <Logo />
      </div>

      <nav className="space-y-0.5 px-2 pt-2" aria-label="Ana menü">
        {NAV_ITEMS.map((item) => {
          const active = view === item.id;
          const count = counts[item.id];
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors cursor-pointer",
                active ? "bg-muted font-medium text-fg" : "text-fg-muted hover:bg-muted/70 hover:text-fg"
              )}
            >
              <item.icon className={cn("h-4 w-4", active ? "text-primary" : "text-fg-subtle")} />
              <span className="flex-1 text-left">{item.label}</span>
              {count !== undefined && count > 0 && (
                <span className="rounded-md bg-muted-strong px-1.5 text-[11px] font-medium text-fg-muted tabular-nums">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="mt-6 flex items-center justify-between px-4">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">Projeler</span>
        <button
          onClick={() => setIsCreating((v) => !v)}
          className="rounded-md p-1 text-fg-subtle hover:bg-muted hover:text-fg cursor-pointer"
          title="Yeni proje"
          aria-label="Yeni proje"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-1 min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2 pb-4">
        {isCreating && (
          <form onSubmit={submit} className="px-1 py-1">
            <input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={() => !title && setIsCreating(false)}
              onKeyDown={(e) => e.key === "Escape" && setIsCreating(false)}
              placeholder="Proje adı, Enter'a bas"
              className="nm-input py-1.5 text-[13px]"
            />
          </form>
        )}
        {projects.length === 0 && !isCreating && (
          <button
            onClick={() => setIsCreating(true)}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-fg-subtle hover:bg-muted cursor-pointer"
          >
            <FolderPlus className="h-4 w-4" />
            Kaynaklarını projelere ayır
          </button>
        )}
        {projects.map((project) => {
          const active = selectedProjectId === project.id && view === "library";
          const Icon = project.focus === "researcher" ? Telescope : project.focus === "creator" ? Sparkles : Folder;
          return (
            <div key={project.id} className="group relative">
              <button
                onClick={() => {
                  onSelectProject(active ? null : project.id);
                  onNavigate("library");
                }}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 pr-8 text-sm transition-colors cursor-pointer",
                  active ? "bg-primary-soft text-primary-soft-fg" : "text-fg-muted hover:bg-muted/70 hover:text-fg"
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0 opacity-70" />
                <span className="flex-1 truncate text-left">{project.title}</span>
                <span className="text-[11px] tabular-nums opacity-70 group-hover:hidden">
                  {cardsCountByProject[project.id] || 0}
                </span>
              </button>
              <button
                onClick={() => onDeleteProject(project.id)}
                className="absolute right-1.5 top-1/2 hidden -translate-y-1/2 rounded p-1 text-fg-subtle hover:bg-danger-soft hover:text-danger group-hover:block cursor-pointer"
                title="Projeyi sil"
                aria-label={`${project.title} projesini sil`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      {plan === "free" && (
        <div className="m-3 rounded-xl border border-border bg-muted/50 p-3">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-fg">
            <Zap className="h-4 w-4 text-primary" /> Pro'ya geç
          </p>
          <p className="mt-1 text-xs leading-relaxed text-fg-muted">
            Sınırsız AI analizi, bilgi haritası ve tarayıcı eklentisi.
          </p>
          <button onClick={onOpenPricing} className="nm-btn-primary mt-3 w-full py-1.5 text-xs">
            Planları incele
          </button>
        </div>
      )}
    </aside>
  );
}
