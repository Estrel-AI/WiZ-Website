"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Play, X } from "lucide-react";
import type { Achievement } from "@/src/types/site";
import { useSiteText } from "@/src/components/website/site-text";

const youtubeId = (url: string) => /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/.exec(url)?.[1];
const isVideo = (url: string) => /\.(mp4|webm)(\?.*)?$/i.test(url);
const arrow = "flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[var(--wz-line)] bg-white text-[var(--wz-navy)] hover:border-[var(--wz-blue2)]";

/** The still picture on a card. Videos play in the pop-up. */
function Cover({ media, title }: { media: string; title: string }) {
  const video = youtubeId(media);
  if (!media) {
    return (
      <span className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[var(--wz-navy)] p-6">
        <span className="wz-grad-bg h-1 w-12 rounded-full" />
        <span className="wz-title text-center text-xl font-bold text-white">{title}</span>
      </span>
    );
  }
  return (
    <span className="relative block h-full w-full">
      {isVideo(media) ? <video src={media} muted playsInline preload="metadata" className="h-full w-full object-cover" /> : <img src={video ? `https://i.ytimg.com/vi/${video}/hqdefault.jpg` : media} alt="" className="h-full w-full object-cover" />}
      {video || isVideo(media) ? <span className="absolute inset-0 m-auto flex h-14 w-14 items-center justify-center rounded-full bg-white/95 shadow-xl"><Play className="ml-1 h-6 w-6 text-[var(--wz-navy)]" /></span> : null}
    </span>
  );
}

function Full({ media, title }: { media: string; title: string }) {
  const video = youtubeId(media);
  if (video) return <iframe className="aspect-video w-full rounded-lg" src={`https://www.youtube-nocookie.com/embed/${video}`} title={title} allow="encrypted-media; picture-in-picture" allowFullScreen />;
  if (isVideo(media)) return <video src={media} controls playsInline preload="metadata" className="max-h-[60vh] w-full rounded-lg bg-black" />;
  return <img src={media} alt={title} className="w-full rounded-lg" />;
}

function Popup({ items, index, onMove, onClose }: { items: Achievement[]; index: number; onMove: (next: number) => void; onClose: () => void }) {
  const tx = useSiteText();
  const dialog = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const item = items[index];
  const media = [item.media, ...(item.gallery ?? []).map((g) => g.media)].filter(Boolean);
  const step = (direction: number) => onMove((index + direction + items.length) % items.length);

  useEffect(() => {
    dialog.current?.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, []);
  useEffect(() => { body.current?.scrollTo(0, 0); }, [index]);

  return (
    <dialog ref={dialog} onClose={onClose} onClick={(e) => { if (e.target === dialog.current) onClose(); }} aria-label={item.title} className="m-auto w-[min(92vw,860px)] max-w-none rounded-2xl p-0 shadow-2xl backdrop:bg-[#0e1e45]/70">
      <div className="flex max-h-[85vh] flex-col bg-white">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--wz-line)] px-5 py-4">
          <div>
            {item.date ? <p className="text-xs font-semibold text-[var(--wz-blue2)]">{item.date}</p> : null}
            <p className="wz-title text-lg font-bold text-[var(--wz-navy)] md:text-xl">{item.title}</p>
          </div>
          <button type="button" aria-label={tx("news.close", "Close")} className={`${arrow} shrink-0`} onClick={onClose}><X className="h-5 w-5" /></button>
        </div>
        <div ref={body} className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          {media.map((url, i) => <Full key={`${index}-${i}`} media={url} title={item.title} />)}
          {item.text ? <p className="font-semibold text-[var(--wz-navy)]">{item.text}</p> : null}
          {item.details ? <p className="whitespace-pre-line leading-relaxed text-[var(--wz-mute)]">{item.details}</p> : null}
          {item.link.label && item.link.href ? <Link href={item.link.href} onClick={onClose} className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--wz-blue)] hover:underline">{item.link.label}<ArrowRight className="h-4 w-4" /></Link> : null}
        </div>
        {items.length > 1 ? (
          <div className="flex items-center justify-between gap-2 border-t border-[var(--wz-line)] px-5 py-3">
            <span className="mr-auto text-xs font-semibold text-[var(--wz-mute)]">{index + 1} / {items.length}</span>
            <button type="button" aria-label={tx("news.previous", "Previous story")} className={arrow} onClick={() => step(-1)}><ChevronLeft className="h-5 w-5" /></button>
            <button type="button" aria-label={tx("news.next", "Next story")} className={arrow} onClick={() => step(1)}><ChevronRight className="h-5 w-5" /></button>
          </div>
        ) : null}
      </div>
    </dialog>
  );
}

export default function Achievements({ items, layout }: { items: Achievement[]; layout: string }) {
  const tx = useSiteText();
  const track = useRef<HTMLDivElement>(null);
  const paused = useRef(false);
  const [open, setOpen] = useState<number | null>(null);
  const carousel = layout !== "tiles";
  const [position, setPosition] = useState({ at: 0, pages: 1 });

  const measure = useCallback(() => {
    const row = track.current;
    const card = row?.firstElementChild as HTMLElement | null;
    if (!row || !card) return;
    const step = card.offsetWidth + 16;
    const pages = Math.max(1, Math.round((row.scrollWidth - row.clientWidth) / step) + 1);
    setPosition({ at: Math.min(pages - 1, Math.round(row.scrollLeft / step)), pages });
  }, []);
  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure, items.length]);
  const dots = items.length <= 3 ? items.length : position.pages;
  const goTo = (page: number) => {
    const card = track.current?.firstElementChild as HTMLElement | null;
    if (card) track.current?.scrollTo({ left: page * (card.offsetWidth + 16), behavior: "smooth" });
  };

  const scroll = useCallback((direction: number) => {
    const row = track.current;
    if (!row) return;
    const end = row.scrollWidth - row.clientWidth;
    const atEdge = direction > 0 ? row.scrollLeft >= end - 4 : row.scrollLeft <= 4;
    const card = row.firstElementChild as HTMLElement | null;
    if (atEdge) row.scrollTo({ left: direction > 0 ? 0 : end, behavior: "smooth" });
    else row.scrollBy({ left: direction * ((card?.offsetWidth ?? row.clientWidth) + 16), behavior: "smooth" });
  }, []);

  // The row moves on by itself, and waits while someone is pointing at it, reading a story or prefers less motion.
  useEffect(() => {
    if (!carousel || open !== null || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => { if (!paused.current) scroll(1); }, 5000);
    return () => window.clearInterval(timer);
  }, [carousel, open, scroll]);

  const pause = (value: boolean) => () => { paused.current = value; };

  return (
    <div className="mt-8" onMouseEnter={pause(true)} onMouseLeave={pause(false)} onFocus={pause(true)} onBlur={pause(false)} onTouchStart={pause(true)}>
      <div className="relative">
      <div ref={track} data-news="" onScroll={measure} className={carousel ? "no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2" : "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"}>
        {items.map((item, index) => (
          <article key={`${item.title}-${index}`} className={`relative flex flex-col overflow-hidden rounded-2xl border border-[var(--wz-line)] bg-white shadow-[0_8px_24px_rgba(14,30,69,0.06)] transition hover:border-[var(--wz-blue-light)] ${carousel ? "w-[85%] shrink-0 snap-start sm:w-[48%] lg:w-[32%]" : ""}`}>
            <div className="aspect-video overflow-hidden"><Cover media={item.media} title={item.title} /></div>
            <div className="flex flex-1 flex-col gap-2 p-5">
              {item.date ? <span className="text-xs font-semibold text-[var(--wz-blue2)]">{item.date}</span> : null}
              <h3 className="text-lg font-bold text-[var(--wz-navy)]">{item.title}</h3>
              <p className="line-clamp-3 flex-1 text-sm leading-relaxed text-[var(--wz-mute)]">{item.text}</p>
              <button type="button" onClick={() => setOpen(index)} className="inline-flex cursor-pointer items-center gap-1 self-start text-sm font-semibold text-[var(--wz-blue)] after:absolute after:inset-0">
                {tx("news.more", "Read more")}<span className="sr-only">: {item.title}</span><ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </article>
        ))}
      </div>
      {carousel && items.length > 1 ? (
        <div className={items.length <= 3 ? "lg:hidden" : ""}>
          <button type="button" aria-label={tx("news.previous", "Previous story")} className={`${arrow} absolute -left-3 top-1/2 z-10 -translate-y-1/2 shadow-lg`} onClick={() => scroll(-1)}><ChevronLeft className="h-5 w-5" /></button>
          <button type="button" aria-label={tx("news.next", "Next story")} className={`${arrow} absolute -right-3 top-1/2 z-10 -translate-y-1/2 shadow-lg`} onClick={() => scroll(1)}><ChevronRight className="h-5 w-5" /></button>
        </div>
      ) : null}
      </div>
      {carousel && items.length > 1 ? (
        <div className={`mt-3 flex items-center justify-center gap-2 ${items.length <= 3 ? "lg:hidden" : ""}`}>
          {Array.from({ length: dots }, (_, i) => (
            <button key={i} type="button" data-dot={i} aria-label={`Show story ${i + 1}`} aria-current={position.at === i} onClick={() => goTo(i)} className="h-2 w-2 cursor-pointer rounded-full bg-[var(--wz-line)] transition-all aria-[current=true]:w-6 aria-[current=true]:bg-[var(--wz-blue)]" />
          ))}
        </div>
      ) : null}
      {open !== null && items[open] ? <Popup items={items} index={open} onMove={setOpen} onClose={() => setOpen(null)} /> : null}
    </div>
  );
}
