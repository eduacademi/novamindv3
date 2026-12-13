import React, { useState } from "react";
import { X, ExternalLink, ShoppingBag, Star, Trash2, Edit3, Check, Tag, Youtube, Instagram, Twitter, MessageSquare, Pin, Video, FileText, Globe, AtSign, Play, Sparkles, Share2 } from "lucide-react";
import { Card, Platform } from "../types";
import { PLATFORMS } from "../lib/platformHelper";
import { getEmbedInfo } from "../lib/embedHelper";
import { decodeHTMLEntities } from "../lib/textHelper";
import { ShareModal } from "./ShareModal";

interface PreviewModalProps {
  card: Card | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdateCard: (updatedCard: Card) => void;
  onDeleteCard: (id: string) => void;
}

export const PreviewModal: React.FC<PreviewModalProps> = (props) => {
  if (!props.isOpen || !props.card) return null;
  // Keyed so per-card state (note draft, delete confirm) resets when the card changes.
  return <PreviewModalContent key={props.card.id} {...props} card={props.card} />;
};

const PreviewModalContent: React.FC<PreviewModalProps & { card: Card }> = ({
  card,
  onClose,
  onUpdateCard,
  onDeleteCard,
}) => {
  const [isEditingNote, setIsEditingNote] = useState(false);
  const [editedNote, setEditedNote] = useState(card.note || "");

  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [showThreadsEmbed, setShowThreadsEmbed] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);

  const platformInfo = PLATFORMS[card.platform] || PLATFORMS.other;
  const embedInfo = getEmbedInfo(card.url, card.platform);

  const getPlatformIcon = (plat: Platform) => {
    switch (plat) {
      case "youtube": return <Youtube className="w-5 h-5 text-red-600" />;
      case "tiktok": return <Video className="w-5 h-5 text-fg" />;
      case "instagram": return <Instagram className="w-5 h-5 text-pink-600" />;
      case "threads": return <AtSign className="w-5 h-5 text-fg" />;
      case "pinterest": return <Pin className="w-5 h-5 text-rose-600" />;
      case "x": return <Twitter className="w-5 h-5 text-sky-500" />;
      case "reddit": return <MessageSquare className="w-5 h-5 text-orange-600" />;
      case "article": return <FileText className="w-5 h-5 text-primary" />;
      default: return <Globe className="w-5 h-5 text-fg-subtle" />;
    }
  };

  const handleSaveNote = () => {
    onUpdateCard({
      ...card,
      note: editedNote.trim(),
    });
    setIsEditingNote(false);
  };

  const handleToggleFavorite = () => {
    onUpdateCard({
      ...card,
      is_favorite: !card.is_favorite,
    });
  };



  const formattedDate = new Date(card.created_at).toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/50 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto">
      
      {/* Backdrop click to close */}
      <div className="fixed inset-0" onClick={onClose} />

      {/* Modal Card Box */}
      <div className="relative w-full max-w-4xl bg-surface border border-border rounded-2xl shadow-pop overflow-hidden z-10 flex flex-col my-auto max-h-[92vh]">
        
        {/* Top Accent Line */}
        <div className={`h-[3.5px] w-full ${platformInfo.topBarClass || 'bg-fg-subtle'}`} />

        {/* Header Bar */}
        <div className="px-5 py-4 bg-surface text-fg flex items-center justify-between border-b border-border">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-muted rounded-xl border border-border">
              {getPlatformIcon(card.platform)}
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-sm tracking-wide text-fg">{platformInfo.name} İçeriği</span>
                {card.author && (
                  <span className="text-xs px-2 py-0.5 rounded-md bg-muted text-fg-muted font-medium">
                    {card.author}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-fg-muted">Canlı Önizleme & Detay Kartı</p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => setIsShareOpen(true)}
              title="İçeriği Paylaş (WhatsApp, X, Telegram, vb.)"
              className="p-2 bg-primary/30 hover:bg-primary/50 text-primary-soft-fg hover:text-fg rounded-xl transition-colors flex items-center space-x-1.5 px-3 text-xs font-semibold border border-primary/30"
            >
              <Share2 className="w-4 h-4 text-primary-soft-fg" />
              <span className="hidden sm:inline">Paylaş</span>
            </button>

            <button
              onClick={handleToggleFavorite}
              title={card.is_favorite ? "Favorilerden Çıkar" : "Favorilere Ekle"}
              className="p-2 bg-muted hover:bg-muted-strong text-fg-muted rounded-xl transition-colors"
            >
              <Star className={`w-4 h-4 ${card.is_favorite ? "fill-amber-400 text-amber-400" : ""}`} />
            </button>

            <button
              onClick={onClose}
              className="p-2 bg-muted hover:bg-muted-strong text-fg-muted hover:text-fg rounded-xl transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Main Content: Split View (Embed Video/Media on left, Card details on right) */}
        <div className="p-5 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left Column: Embed / Media Player / Threads Post Card */}
          <div className="lg:col-span-7 flex flex-col items-center justify-center bg-background/5 rounded-2xl p-2 border border-border/80">
            {card.platform === "threads" ? (
              !showThreadsEmbed ? (
                <div className="w-full bg-surface text-fg p-5 sm:p-6 rounded-2xl border border-border shadow-pop flex flex-col justify-between space-y-4 my-auto">
                  {/* Threads Card Header */}
                  <div className="flex items-center justify-between pb-3 border-b border-border">
                    <div className="flex items-center space-x-2.5">
                      <div className="w-9 h-9 rounded-full bg-muted border border-border flex items-center justify-center font-bold text-fg text-base">
                        @
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="font-bold text-sm text-fg">{card.author || "Threads Kullanıcısı"}</span>
                          <span className="px-2 py-0.5 text-[10px] bg-muted text-fg-muted rounded border border-border font-semibold">
                            Threads
                          </span>
                        </div>
                        <p className="text-[11px] text-fg-muted">Orijinal Paylaşım Metni</p>
                      </div>
                    </div>

                    {embedInfo.embedUrl && (
                      <button
                        onClick={() => setShowThreadsEmbed(true)}
                        className="px-2.5 py-1 text-[11px] bg-muted hover:bg-muted-strong text-fg border border-border rounded-lg transition-colors font-medium flex items-center space-x-1"
                        title="İçeriği gömülü iframe olarak göster"
                      >
                        <Video className="w-3.5 h-3.5 text-primary-soft-fg" />
                        <span>Embed Görünümü</span>
                      </button>
                    )}
                  </div>

                  {/* Threads Post Content / Description */}
                  <div className="space-y-3 py-1">
                    <div className="p-4 bg-surface/90 border border-border rounded-xl text-xs sm:text-sm text-fg leading-relaxed whitespace-pre-wrap">
                      "{decodeHTMLEntities(card.description || card.title || "Threads paylaşımının açıklama metni çekilemedi.")}"
                    </div>

                    {card.thumbnail_url && !imgFailed && (
                      <div className="relative rounded-xl overflow-hidden border border-border max-h-60 bg-black">
                        <img
                          src={card.thumbnail_url}
                          alt={card.title || "Threads Görseli"}
                          referrerPolicy="no-referrer"
                          onError={() => setImgFailed(true)}
                          className="w-full h-auto max-h-60 object-cover"
                        />
                      </div>
                    )}
                  </div>

                  {/* Threads Footer */}
                  <div className="pt-3 border-t border-border flex items-center justify-between">
                    <span className="text-[11px] text-fg-muted font-medium">Threads Post Detayı</span>
                    <a
                      href={card.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-1.5 bg-surface text-fg hover:bg-muted rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-transform hover:scale-105"
                    >
                      <span>Threads'te Orijinalini Aç</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              ) : (
                <div className="w-full flex flex-col items-center space-y-2">
                  <div className={`relative ${embedInfo.aspectClass}`}>
                    <iframe
                      src={embedInfo.embedUrl!}
                      title={card.title || "Threads Embed"}
                      className="w-full h-full border-0 rounded-2xl shadow-inner"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                    />
                  </div>
                  <button
                    onClick={() => setShowThreadsEmbed(false)}
                    className="px-3 py-1 bg-muted hover:bg-muted-strong text-fg text-xs rounded-lg font-medium transition-colors"
                  >
                    Metin Kartı Görünümüne Dön
                  </button>
                </div>
              )
            ) : embedInfo.embedUrl ? (
              <div className={`relative ${embedInfo.aspectClass}`}>
                <iframe
                  src={embedInfo.embedUrl}
                  title={card.title || "Sosyal Medya Embed"}
                  className="w-full h-full border-0 rounded-2xl shadow-inner"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              </div>
            ) : card.thumbnail_url && !imgFailed ? (
              <div className="relative w-full rounded-2xl overflow-hidden border border-border bg-surface group">
                <img
                  src={card.thumbnail_url}
                  alt={card.title || "Görsel Önizleme"}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-auto max-h-[480px] object-contain mx-auto"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-transparent flex items-end p-4">
                  <a
                    href={card.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2 bg-surface/90 hover:bg-surface text-fg rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-lg backdrop-blur-sm transition-transform hover:scale-105"
                  >
                    <span>Orijinal Bağlantıyı Aç</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ) : (
              <div className="w-full py-16 flex flex-col items-center justify-center text-center p-6 bg-muted/80 rounded-2xl border border-border">
                <div className="w-12 h-12 rounded-2xl bg-primary-soft border border-primary/30 flex items-center justify-center text-primary mb-3">
                  {getPlatformIcon(card.platform)}
                </div>
                <h4 className="font-bold text-fg text-sm">{platformInfo.name} Sayfası</h4>
                <p className="text-xs text-fg-subtle mt-1 mb-4 max-w-xs">
                  Bu içerik doğrudan gömülü video sunmuyor. Aşağıdaki butona tıklayarak orijinal web sayfasını ziyaret edebilirsiniz.
                </p>
                <a
                  href={card.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 bg-primary hover:bg-primary text-white rounded-xl text-xs font-bold inline-flex items-center space-x-1.5 shadow-card"
                >
                  <span>Sayfayı Yeni Sekmede Aç</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}
          </div>

          {/* Right Column: Information & Notes */}
          <div className="lg:col-span-5 space-y-4">
            
            {/* Category & Date */}
            <div className="flex items-center justify-between text-xs text-fg-subtle">
              <span className="px-2.5 py-1 rounded-full bg-primary-soft text-primary font-bold border border-primary/30">
                {card.category || "Genel"}
              </span>
              <time className="text-[11px] font-medium text-fg-muted">{formattedDate}</time>
            </div>

            {/* Title */}
            <h2 className="text-base sm:text-lg font-bold text-fg leading-snug">
              {decodeHTMLEntities(card.title) || "İsimsiz İçerik"}
            </h2>

            {/* Core Personal Note Box (editable) */}
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-fg leading-relaxed shadow-card">
              <div className="flex items-center justify-between font-bold text-[10px] uppercase tracking-wider text-amber-800 mb-1.5">
                <span className="flex items-center space-x-1">
                  <Sparkles className="w-3 h-3 text-amber-600" />
                  <span>Kişisel Notunuz & Fikriniz</span>
                </span>
                {!isEditingNote && (
                  <button
                    onClick={() => setIsEditingNote(true)}
                    className="p-1 hover:bg-amber-200/60 rounded text-amber-800 transition-colors"
                    title="Notu Düzenle"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {isEditingNote ? (
                <div className="space-y-2 mt-1">
                  <textarea
                    rows={4}
                    value={editedNote}
                    onChange={(e) => setEditedNote(e.target.value)}
                    className="w-full p-2.5 bg-surface border border-amber-300 rounded-xl text-xs text-fg focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <div className="flex justify-end space-x-2">
                    <button
                      onClick={() => setIsEditingNote(false)}
                      className="px-2.5 py-1 text-xs bg-muted-strong hover:bg-border-strong text-fg rounded-lg"
                    >
                      İptal
                    </button>
                    <button
                      onClick={handleSaveNote}
                      className="px-3 py-1 text-xs bg-amber-600 hover:bg-amber-500 text-white rounded-lg font-bold flex items-center space-x-1"
                    >
                      <Check className="w-3 h-3" />
                      <span>Kaydet</span>
                    </button>
                  </div>
                </div>
              ) : (
                <p className="whitespace-pre-wrap italic font-sans text-fg">
                  "{decodeHTMLEntities(card.note) || "Henüz özel not yazılmadı."}"
                </p>
              )}
            </div>

            {/* Description */}
            {card.description && (
              <div className="p-3 bg-muted border border-border/80 rounded-2xl space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-fg-muted">İçerik Özeti / Açıklama</p>
                <p className="text-xs text-fg-subtle leading-relaxed max-h-36 overflow-y-auto pr-1">
                  {decodeHTMLEntities(card.description)}
                </p>
              </div>
            )}

            {/* Tags */}
            {card.tags && card.tags.length > 0 && (
              <div className="space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-fg-muted">Etiketler</p>
                <div className="flex flex-wrap gap-1.5">
                  {card.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs bg-muted text-fg border border-border font-medium"
                    >
                      <Tag className="w-3 h-3 mr-1 text-fg-muted" />
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Action Bar */}
            <div className="pt-2 border-t border-border space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <a
                  href={card.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 bg-primary hover:bg-primary text-white font-bold text-xs rounded-xl flex items-center justify-center space-x-1.5 shadow-card transition-colors"
                >
                  <span>Kaynağa Git</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                <button
                  onClick={() => setIsShareOpen(true)}
                  className="py-2.5 bg-surface hover:bg-muted text-fg font-bold text-xs rounded-xl flex items-center justify-center space-x-1.5 shadow-card transition-colors"
                >
                  <Share2 className="w-3.5 h-3.5 text-primary-soft-fg" />
                  <span>Paylaş</span>
                </button>
              </div>

              <div className="flex items-center space-x-2">


                {isConfirmingDelete ? (
                  <div className="flex items-center space-x-1.5 p-1 bg-rose-50 border border-rose-200 rounded-xl animate-in fade-in">
                    <span className="text-[11px] text-rose-800 font-bold px-1.5">Emin misiniz?</span>
                    <button
                      onClick={() => {
                        onDeleteCard(card.id);
                        setIsConfirmingDelete(false);
                        onClose();
                      }}
                      className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-lg transition-colors"
                    >
                      Evet, Sil
                    </button>
                    <button
                      onClick={() => setIsConfirmingDelete(false)}
                      className="px-2 py-1 bg-muted-strong hover:bg-border-strong text-fg font-semibold text-xs rounded-lg transition-colors"
                    >
                      İptal
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setIsConfirmingDelete(true)}
                    className="p-2.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-xl transition-colors"
                    title="Kartı Sil"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

          </div>

        </div>

      </div>

      {/* Share Modal */}
      <ShareModal
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        title={card.title || "Bookmark / Not"}
        url={card.url}
        note={card.note}
        author={card.author}
      />

    </div>
  );
};
