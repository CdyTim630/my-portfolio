"use client";

import { useRef, useState, type MouseEvent, type ReactNode } from "react";

/** Opens any photo of the article at full size, with the others one key away. */
export default function PhotoViewer({ children, className }: { children: ReactNode; className?: string }) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [photos, setPhotos] = useState<{ src: string; alt: string }[]>([]);
  const [index, setIndex] = useState(0);
  const touchRef = useRef<{ x: number; y: number } | null>(null);
  const photo = photos[index];

  function open(event: MouseEvent) {
    const link = (event.target as HTMLElement).closest<HTMLAnchorElement>("a[data-photo]");
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    const links = Array.from(
      bodyRef.current!.querySelectorAll<HTMLAnchorElement>("a[data-photo]"),
    );
    setPhotos(
      links.map((entry) => ({
        src: entry.href,
        alt: entry.querySelector("img")?.alt ?? "",
      })),
    );
    setIndex(links.indexOf(link));
    dialogRef.current?.showModal();
    // Arrow keys then turn the pages without marking a button.
    dialogRef.current?.focus();
  }
  const step = (by: number) =>
    setIndex((at) => (at + by + photos.length) % photos.length);

  return (
    <div ref={bodyRef} className={className} onClick={open}>
      {children}
      <dialog
        ref={dialogRef}
        className="bl-viewer"
        tabIndex={-1}
        aria-label="照片"
        onClick={(event) => {
          event.stopPropagation();
          if (!(event.target as HTMLElement).closest("img, button")) dialogRef.current?.close();
        }}
        onTouchStart={({ touches }) => {
          touchRef.current =
            touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null;
        }}
        onTouchEnd={({ changedTouches }) => {
          const touch = changedTouches[0];
          const from = touchRef.current;
          touchRef.current = null;
          if (!from) return;
          const x = touch.clientX - from.x;
          if (Math.abs(x) > 44 && Math.abs(x) > Math.abs(touch.clientY - from.y) * 1.5)
            step(x < 0 ? 1 : -1);
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") step(1);
          if (event.key === "ArrowLeft") step(-1);
        }}
      >
        {photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo.src} alt={photo.alt} />
        )}
        <div className="bl-viewer-bar">
          <button type="button" onClick={() => step(-1)} aria-label="上一張">
            <Arrow d="M15 5l-7 7 7 7" />
          </button>
          <p aria-live="polite">
            {index + 1} / {photos.length}
          </p>
          <button type="button" onClick={() => step(1)} aria-label="下一張">
            <Arrow d="M9 5l7 7-7 7" />
          </button>
        </div>
        <button
          type="button"
          className="bl-viewer-close"
          onClick={() => dialogRef.current?.close()}
          aria-label="關閉"
        >
          <Arrow d="M6 6l12 12M18 6L6 18" />
        </button>
      </dialog>
    </div>
  );
}

function Arrow({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
