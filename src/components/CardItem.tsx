import React, { useState } from "react";
import {
  ExternalLink,
  Star,
  Trash2,
  Pencil,
  Youtube,
  Instagram,
  Twitter,
  MessageSquare,
  Pin,
  Video,
  FileText,
  Globe,
  AtSign,
  Share2,
  Feather,
  Check,
} from "lucide-react";
import { Card, Platform } from "../types";
import { PLATFORMS } from "../lib/platformHelper";
import { decodeHTMLEntities } from "../lib/textHelper";
import { cn } from "../lib/utils";
import { ShareModal } from "./ShareModal";

interface CardItemProps {
  card: Card;
  isSelected?: boolean;
  onToggleSelect?: (id: string) => void;
  onUpdateCard: (updatedCard: Card) => void;
  onDeleteCard: (id: string) => void;
  onOpenPreview?: (card: Card) => void;
}

const PLATFORM_ICON: Record<Platform, React.ReactNode> = {
  youtube: <Youtube className="h-3.5 w-3.5 text-red-500" />,
  tiktok: <Video className="h-3.5 w-3.5" />,
  instagram: <Instagram className="h-3.5 w-3.5 text-pink-500" />,
  threads: <AtSign className="h-3.5 w-3.5" />,
  pinterest: <Pin className="h-3.5 w-3.5 text-red-600" />,
  x: <Twitter className="h-3.5 w-3.5 text-sky-500" />,
  reddit: <MessageSquare className="h-3.5 w-3.5 text-orange-500" />,
  article: <FileText className="h-3.5 w-3.5 text-emerald-500" />,
  poem: <Feather className="h-3.5 w-3.5 text-amber-500" />,
  document: <FileText className="h-3.5 w-3.5 text-blue-500" />,
  note: <FileText className="h-3.5 w-3.5 text-fg-subtle" />,
  other: <Globe className="h-3.5 w-3.5 text-fg-subtle" />,
};

export const CardItem: React.FC<CardItemProps> = ({
  card,
  isSelected = false,
  onToggleSelect,
  onUpdateCard,
  onDeleteCard,
  onOpenPreview,
}) => {
  const [isEditingNote, setIsEditingNote] = useState(false);
  const [editedNote, setEditedNote] = useState(card.note || "");
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);

  const platformInfo = PLATFORMS[card.platform] || PLATFORMS.other;
  const title = decodeHTMLEntities(card.title) || "İsimsiz not";
  const note = decodeHTMLEntities(card.note);
  const hasThumb = !!card.thumbnail_url && !imgFailed;

  const formattedDate = new Date(card.created_at).toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const saveNote = () => {
    onUpdateCard({ ...card, note: editedNote.trim() });
    setIsEditingNote(false);
  };

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-xl border bg-surface shadow-card transition-all duration-200 hover:shadow-pop",
        isSelected ? "border-primary ring-2 ring-primary/40" : "border-border hover:border-border-strong"
      )}
    >
      {/* Thumbnail */}
      {hasThumb ? (
        <button
          type="button"
          onClick={() => onOpenPreview?.(card)}
          className="relative block aspect-[16/9] w-full overflow-hidden bg-muted cursor-pointer"
          aria-label={`${title} önizlemesini aç`}
        >
          <img
            src={card.thumbnail_url!}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            onError={() => setImgFailed(true)}
          />
        </button>
      ) : (
        <div className={cn("h-1 w-full", platformInfo.topBarClass)} />
      )}

      {/* Overlay controls */}
      {onToggleSelect && (
        <label
          className={cn(
            "absolute left-2.5 top-2.5 z-10 flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border bg-surface/90 backdrop-blur transition-opacity",
            isSelected ? "border-primary opacity-100" : "border-border opacity-0 group-hover:opacity-100 focus-within:opacity-100",
            !hasThumb && "top-3.5"
          )}
          title="Seç"
        >
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => onToggleSelect(card.id)}
            className="sr-only"
            aria-label="Kartı seç"
          />
          {isSelected ? (
            <span className="flex h-4 w-4 items-center justify-center rounded bg-primary text-white">
              <Check className="h-3 w-3" strokeWidth={3} />
            </span>
          ) : (
            <span className="h-4 w-4 rounded border border-border-strong" />
          )}
        </label>
      )}

      <button
        type="button"
        onClick={() => onUpdateCard({ ...card, is_favorite: !card.is_favorite })}
        title={card.is_favorite ? "Favorilerden çıkar" : "Favorilere ekle"}
        aria-pressed={!!card.is_favorite}
        className={cn(
          "absolute right-2.5 top-2.5 z-10 flex h-7 w-7 items-center justify-center rounded-md border border-border bg-surface/90 backdrop-blur transition-opacity cursor-pointer",
          card.is_favorite ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100",
          !hasThumb && "top-3.5"
        )}
      >
        <Star className={cn("h-3.5 w-3.5", card.is_favorite ? "fill-amber-400 text-amber-500" : "text-fg-subtle")} />
      </button>

      {/* Body */}
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className={cn("flex items-center gap-2 text-xs text-fg-subtle", !hasThumb && onToggleSelect && "pl-8 pr-8")}>
          <span className="inline-flex items-center gap-1.5 font-medium text-fg-muted">
            {PLATFORM_ICON[card.platform] || PLATFORM_ICON.other}
            {platformInfo.name}
          </span>
          <span aria-hidden>·</span>
          <time dateTime={new Date(card.created_at).toISOString()}>{formattedDate}</time>
        </div>

        <h3
          onClick={() => onOpenPreview?.(card)}
          className="line-clamp-2 cursor-pointer text-[15px] font-semibold leading-snug tracking-tight text-fg transition-colors hover:text-primary"
        >
          {title}
        </h3>

        {isEditingNote ? (
          <div className="space-y-2">
            <textarea
              rows={3}
              value={editedNote}
              autoFocus
              onChange={(e) => setEditedNote(e.target.value)}
              className="nm-input resize-none text-[13px]"
              placeholder="Bu kaynakla ilgili notun..."
            />
            <div className="flex justify-end gap-1.5">
              <button onClick={() => setIsEditingNote(false)} className="nm-btn-ghost px-2.5 py-1 text-xs">
                İptal
              </button>
              <button onClick={saveNote} className="nm-btn-primary px-2.5 py-1 text-xs">
                Kaydet
              </button>
            </div>
          </div>
        ) : note ? (
          <button
            type="button"
            onClick={() => setIsEditingNote(true)}
            className="group/note rounded-lg border-l-2 border-primary/40 bg-muted/60 px-3 py-2 text-left text-[13px] leading-relaxed text-fg-muted transition-colors hover:bg-muted cursor-text"
            title="Notu düzenle"
          >
            <span className="line-clamp-3">{note}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setIsEditingNote(true)}
            className="inline-flex items-center gap-1.5 self-start text-xs text-fg-subtle hover:text-primary cursor-pointer"
          >
            <Pencil className="h-3 w-3" /> Not ekle
          </button>
        )}

        {(card.category || card.tags?.length > 0) && (
          <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-1">
            {card.category && (
              <span className="rounded-md bg-primary-soft px-2 py-0.5 text-[11px] font-medium text-primary-soft-fg">
                {card.category}
              </span>
            )}
            {card.tags?.slice(0, 3).map((tag) => (
              <span key={tag} className="rounded-md bg-muted px-1.5 py-0.5 text-[11px] text-fg-muted">
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-border px-2 py-1.5">
        <div className="flex items-center">
          <IconButton title="Notu düzenle" onClick={() => setIsEditingNote(true)}>
            <Pencil className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton title="Paylaş" onClick={() => setIsShareOpen(true)}>
            <Share2 className="h-3.5 w-3.5" />
          </IconButton>
          {isConfirmingDelete ? (
            <span className="ml-1 flex items-center gap-1">
              <button
                onClick={() => onDeleteCard(card.id)}
                className="rounded-md bg-danger px-2 py-1 text-[11px] font-semibold text-white cursor-pointer"
              >
                Sil
              </button>
              <button
                onClick={() => setIsConfirmingDelete(false)}
                className="rounded-md px-2 py-1 text-[11px] text-fg-muted hover:bg-muted cursor-pointer"
              >
                Vazgeç
              </button>
            </span>
          ) : (
            <IconButton title="Sil" onClick={() => setIsConfirmingDelete(true)} danger>
              <Trash2 className="h-3.5 w-3.5" />
            </IconButton>
          )}
        </div>
        {card.url && (
          <a
            href={card.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-fg-muted hover:bg-muted hover:text-primary"
          >
            Aç <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>

      <ShareModal
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        title={title}
        url={card.url}
        note={card.note}
        author={card.author}
      />
    </article>
  );
};

function IconButton({
  children,
  title,
  onClick,
  danger,
}: {
  children: React.ReactNode;
  title: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      className={cn(
        "flex h-7 w-7 items-center justify-center rounded-md text-fg-subtle transition-colors hover:bg-muted cursor-pointer",
        danger ? "hover:text-danger" : "hover:text-fg"
      )}
    >
      {children}
    </button>
  );
}
