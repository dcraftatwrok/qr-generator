"use client";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { AppWindow, BookOpen, BriefcaseBusiness, Check, ChevronLeft, ChevronRight, ContactRound, FileText, Globe2, Image, LayoutTemplate, Link, ListMusic, LoaderCircle, LockKeyhole, Mail, MessageCircle, MessageSquare, Music2, Package, QrCode, Share2, Star, Ticket, Type, UserRoundPlus, Video, Wifi } from "lucide-react";
import { contentKinds, type ContentKind } from "@/domain/qr-content";
import { isGuestKind } from "@/domain/qr-access";
import { accessMessages } from "@/i18n/access-messages";
import { contentMessages } from "@/i18n/content-messages";
import { messages, type Locale } from "@/i18n/messages";
const icons = { url: Globe2, text: Type, pdf: FileText, image: Image, vcardPlus: UserRoundPlus, video: Video, links: Link, vcard: ContactRound, whatsapp: MessageCircle, social: Share2, wifi: Wifi, mp3: Music2, email: Mail, business: BriefcaseBusiness, coupon: Ticket, app: AppWindow, landing: LayoutTemplate, product: Package, menu: BookOpen, feedback: Star, sms: MessageSquare, playlist: ListMusic, barcode: QrCode };
export function QRTypePicker({ kind, onKind, locale, signedIn, pendingKind, layout = "carousel" }: { layout?: "carousel" | "grid"; pendingKind?: ContentKind | null; signedIn: boolean; kind: ContentKind | null; onKind: (kind: ContentKind) => void; locale: Locale }) {
  const t = contentMessages[locale];
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const updateEdges = () => { const el = track.current; if (el) setEdges({ start: el.scrollLeft < 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 }); };
  useEffect(() => { const el = track.current; if (!el) return; const observer = new ResizeObserver(updateEdges); observer.observe(el); updateEdges(); return () => observer.disconnect(); }, []);
  useEffect(() => {
    const el = track.current, button = el?.querySelector<HTMLButtonElement>(`[data-kind="${kind}"]`);
    if (!el || !button || layout === "grid") return;
    if (button.offsetLeft < el.scrollLeft) el.scrollLeft = button.offsetLeft;
    else if (button.offsetLeft + button.offsetWidth > el.scrollLeft + el.clientWidth) el.scrollLeft = button.offsetLeft + button.offsetWidth - el.clientWidth;
    updateEdges();
  }, [kind, locale, layout]);
  function move(direction: number) { const el = track.current; if (el) el.scrollBy({ left: direction * el.clientWidth * .8, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" }); }
  function keyboard(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const next = event.key === "ArrowRight" ? Math.min(index + 1, contentKinds.length - 1) : event.key === "ArrowLeft" ? Math.max(index - 1, 0) : event.key === "Home" ? 0 : event.key === "End" ? contentKinds.length - 1 : null;
    if (next === null) return; event.preventDefault(); track.current?.querySelector<HTMLButtonElement>(`[data-kind="${contentKinds[next]}"]`)?.focus();
  }
  return <div className={`content-picker${layout === "grid" ? " content-picker-grid" : ""}`}>
    {!signedIn && <p className="type-access-hint" id="type-access-hint">{accessMessages[locale].hint}</p>}
    {layout === "carousel" && <div className="content-picker-toolbar"><span>{t.browse}</span><div><button type="button" aria-label={t.previous} aria-controls="qr-types" disabled={edges.start} onClick={() => move(-1)}><ChevronLeft size={17}/></button><button type="button" aria-label={t.next} aria-controls="qr-types" disabled={edges.end} onClick={() => move(1)}><ChevronRight size={17}/></button></div></div>}
    <div id="qr-types" ref={track} className="type-picker" role="group" aria-label={messages[locale].typeGroup} onScroll={updateEdges}>
      {contentKinds.map((id, index) => { const Icon = icons[id]; const locked = !signedIn && !isGuestKind(id); return <button type="button" key={id} data-kind={id} aria-label={t.labels[id]} aria-describedby={locked ? "type-access-hint" : undefined} aria-haspopup={locked ? "dialog" : undefined} aria-busy={pendingKind === id} aria-pressed={kind === id} className={kind === id ? "type-card selected" : "type-card"} onKeyDown={event => keyboard(event, index)} onClick={() => onKind(id)}>{pendingKind === id ? <LoaderCircle size={21} className="type-loading"/> : <Icon size={21}/>}<strong>{t.labels[id]}</strong>{locked && <LockKeyhole size={12} className="type-lock" aria-label={accessMessages[locale].locked}/>} {kind === id && <Check size={12} className="type-check"/>}</button>; })}
    </div>
  </div>;
}
