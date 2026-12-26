"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { isResizable } from "@/lib/cms-images";
import type { Photo } from "./article";

/** Stories told in photos are mostly upright phone pictures; elsewhere they are screenshots. */
const expectedShape = (total: number) => (total >= 6 ? 9 / 16 : 16 / 9);

/**
 * Photos that follow each other share rows of equal height, uncropped. A shape
 * the server could not tell is learned as the photo loads, before it is in view.
 */
export default function Photos({
  photos,
  first,
  total,
  title,
}: {
  photos: Photo[];
  /** The number of the first photo here, counted through the whole article. */
  first: number;
  total: number;
  title: string;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [shapes, setShapes] = useState<Record<number, number>>({});
  const expected = expectedShape(total);
  const known = photos.map(({ width, height }) => (width && height ? width / height : null));
  const ratios = known.map((ratio, index) => ratio ?? shapes[index] ?? expected);
  const wide = shares(ratios, 1.6);
  const narrow = shares(ratios, 1.1);
  const sum = ratios.reduce((all, ratio) => all + ratio, 0);

  // Starts loading well ahead of the reader, and takes each shape from the first
  // bytes of the file, so a photo has its place before it can be seen.
  const pending = known.filter((ratio, index) => !ratio && !shapes[index]).length;
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let timer = 0;
    function learn() {
      const found = Array.from(root!.querySelectorAll("img")).flatMap((image, index) =>
        image.naturalWidth ? [[index, image.naturalWidth / image.naturalHeight] as const] : [],
      );
      const learned = Object.fromEntries(found);
      setShapes((before) =>
        found.length > Object.keys(before).length ? learned : before,
      );
    }
    const near = new IntersectionObserver(
      ([entry]) => {
        clearInterval(timer);
        if (!entry.isIntersecting) return;
        root.querySelectorAll("img").forEach((image) => (image.loading = "eager"));
        if (pending) timer = window.setInterval(learn, 120);
      },
      { rootMargin: "250% 0px" },
    );
    near.observe(root);
    return () => {
      clearInterval(timer);
      near.disconnect();
    };
  }, [pending]);

  return (
    <div ref={rootRef} className="bl-photos" data-loose={sum < 1.3 ? "" : undefined} data-wide={photos.length === 1 && sum >= 1.3 ? "" : undefined} data-reveal="" style={{ "--upright": sum } as CSSProperties}>
      {photos.map(({ src, alt, width, height }, index) => (
        <a
          key={`${index}-${src}`}
          href={src}
          data-photo=""
          data-guess={known[index] ? undefined : ""}
          aria-label={`放大照片 ${first + index}，共 ${total} 張`}
          style={
            {
              "--ratio": ratios[index],
              "--wide": wide[index].share,
              "--wide-gaps": wide[index].gaps,
              "--narrow": narrow[index].share,
              "--narrow-gaps": narrow[index].gaps,
            } as CSSProperties
          }
        >
          <Image
            src={src}
            // Only a starting shape where the size is unknown; the styles set the real one.
            width={width ?? 1200}
            height={height ?? Math.round(1200 / expected)}
            sizes={`(max-width: 640px) ${Math.ceil(narrow[index].share * 100)}vw, ${Math.ceil(wide[index].share * (photos.length === 1 && sum >= 1.3 ? 904 : 720))}px`}
            unoptimized={!isResizable(src)}
            alt={alt && alt !== "Image" ? alt : `${title}，照片 ${first + index}`}
          />
        </a>
      ))}
    </div>
  );
}

/** Fills rows until each is at least `full` times as wide as it is high. */
function shares(ratios: number[], full: number) {
  const rows: number[][] = [[]];
  const width = (row: number[]) => row.reduce((sum, index) => sum + ratios[index], 0);
  ratios.forEach((_, index) => {
    if (width(rows.at(-1)!) >= full) rows.push([]);
    rows.at(-1)!.push(index);
  });
  // A short last row joins the one above instead of standing alone.
  if (rows.length > 1 && width(rows.at(-1)!) < full) rows.at(-2)!.push(...rows.pop()!);
  return rows.flatMap((row) =>
    row.map((index) => ({ share: ratios[index] / width(row), gaps: row.length - 1 })),
  );
}
