"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { ProductAttachment } from "@/data/products";
import attachmentPreviews from "@/data/attachment-previews.json";

type Props = { description: string; attachments?: ProductAttachment[] };
type Viewer = { file: string; src: string; ready: boolean; error: boolean };

const previews = attachmentPreviews as Record<string, string>;
const isImage = (file: string) => /\.(png|jpe?g|gif|webp|avif|svg)(?:[?#].*)?$/i.test(file);
const isSafeFile = (file: string) => file.startsWith("/products/uploads/") || /^https:\/\//i.test(file);
const previewFor = (file: string) => previews[file] || file;

// Shared across all description paragraphs and model selectors on a page.
const pending = new Map<string, HTMLImageElement>();
const warmed = new Set<string>();

function warmImage(src: string) {
  if (typeof window === "undefined" || !src.startsWith("/products/attachment-previews/") ||
      pending.has(src) || warmed.has(src)) return;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType ?? "")) return;
  const image = new window.Image();
  pending.set(src, image);
  image.fetchPriority = "low";
  image.decoding = "async";
  image.onload = () => {
    pending.delete(src);
    if (warmed.size >= 48) {
      const oldest = warmed.values().next().value;
      if (oldest) warmed.delete(oldest);
    }
    warmed.add(src);
  };
  image.onerror = () => pending.delete(src);
  image.src = src;
}

export default function ProductDescription({ description, attachments = [] }: Props) {
  const [viewer, setViewer] = useState<Viewer | null>(null);
  const matches = attachments.filter((item) => item.phrase && item.file && description.includes(item.phrase));
  const parts: { text: string; file?: string }[] = [];
  let position = 0;
  while (position < description.length) {
    const candidates = matches.map((item) => ({ ...item, index: description.indexOf(item.phrase, position) })).filter((item) => item.index >= 0).sort((a, b) => a.index - b.index || b.phrase.length - a.phrase.length);
    const match = candidates[0];
    if (!match) { parts.push({ text: description.slice(position) }); break; }
    if (match.index > position) parts.push({ text: description.slice(position, match.index) });
    parts.push({ text: match.phrase, file: match.file });
    position = match.index + match.phrase.length;
  }

  // Preload only previews for actually rendered links, never original scans or PDFs.
  // The short delay gives the primary page content a head start.
  const preloadKey = JSON.stringify([...new Set(parts.flatMap((part) =>
    part.file && isSafeFile(part.file) && isImage(part.file) ? [previewFor(part.file)] : []
  ))].sort());
  useEffect(() => {
    const urls = JSON.parse(preloadKey) as string[];
    if (!urls.length) return;
    const timeout = window.setTimeout(() => urls.forEach(warmImage), 600);
    return () => window.clearTimeout(timeout);
  }, [preloadKey]);

  const opened = Boolean(viewer);
  useEffect(() => {
    if (!opened) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setViewer(null);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [opened]);

  const english = typeof window !== "undefined" && /^\/en(?:\/|$)/.test(window.location.pathname);
  const closeLabel = english ? "Close" : "Затвори";
  const updateViewer = (file: string, src: string, update: Partial<Viewer>) => {
    setViewer(current => current?.file === file && current.src === src ? { ...current, ...update } : current);
  };

  return <>
    {parts.map((part, index) => part.file && isSafeFile(part.file) ? (
      <a key={index} href={part.file} target="_blank" rel="noopener noreferrer"
        className="relative z-20 font-medium text-blue-600 no-underline hover:text-blue-800"
        onPointerEnter={() => { if (part.file && isImage(part.file)) warmImage(previewFor(part.file)); }}
        onFocus={() => { if (part.file && isImage(part.file)) warmImage(previewFor(part.file)); }}
        onClick={(event) => {
          event.stopPropagation();
          if (part.file && isImage(part.file) && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
            event.preventDefault();
            setViewer({ file: part.file, src: previewFor(part.file), ready: false, error: false });
          }
        }}>{part.text}</a>
    ) : <span key={index}>{part.text}</span>)}
    {viewer && typeof document !== "undefined" && createPortal(
      <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/85 p-5 pt-16" role="dialog" aria-modal="true"
        aria-label={english ? "Image preview" : "Преглед на изображение"} onClick={(event) => { event.stopPropagation(); setViewer(null); }}>
        <div className="absolute right-4 top-4 flex items-center gap-2">
          <a href={viewer.file} target="_blank" rel="noopener noreferrer" onClick={event => event.stopPropagation()}
            className="rounded-full bg-white px-4 py-2 text-sm font-medium text-black">
            {english ? "Full resolution" : "Оригинален размер"}
          </a>
          <button type="button" autoFocus className="rounded-full bg-white px-4 py-2 text-black"
            onClick={(event) => { event.stopPropagation(); setViewer(null); }} aria-label={closeLabel}>✕</button>
        </div>
        {!viewer.ready && !viewer.error && <div className="absolute flex items-center gap-3 text-sm text-white" role="status">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" aria-hidden="true"/>
          {english ? "Loading image…" : "Зареждане на изображението…"}
        </div>}
        {viewer.error ? <p className="text-sm text-white" role="alert">{english ? "The image could not be loaded. Open the original above." : "Изображението не можа да се зареди. Отворете оригинала от бутона горе."}</p> :
          /* Reveal only after complete loading and decoding, not progressively from top to bottom. */
          /* eslint-disable-next-line @next/next/no-img-element */
          <img key={viewer.src} src={viewer.src} alt={english ? "Attached image" : "Прикачено изображение"}
            loading="eager" fetchPriority="high" decoding="async"
            className="max-h-[calc(100dvh-5rem)] max-w-full object-contain"
            style={{ opacity: viewer.ready ? 1 : 0 }}
            onClick={event => event.stopPropagation()}
            onLoad={event => {
              const { file, src } = viewer;
              const element = event.currentTarget;
              void element.decode().catch(() => {}).then(() => updateViewer(file, src, { ready: true }));
            }}
            onError={() => {
              if (viewer.src !== viewer.file) updateViewer(viewer.file, viewer.src, { src: viewer.file, ready: false });
              else updateViewer(viewer.file, viewer.src, { error: true });
            }}
          />}
      </div>, document.body)}
  </>;
}
