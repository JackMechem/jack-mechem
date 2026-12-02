"use client";

/**
 * A roll laid out like large framed prints on a wall: rows of one to three
 * photos (one or two on a phone, in roll order) that each fill the width, every print in a row the
 * same height, with only a narrow gap between frames. Hovering a print shows
 * its frame number and title; clicking opens it full screen (onOpen).
 *
 * Where each row breaks is worked out here (rowsFor) from the width of the
 * wall and the screen height; the sizes within a row are plain CSS (each
 * print grows in proportion to its aspect ratio, see .gal-row).
 * Used by PhotoLibrary. Styles: styles/photos.css (.gallery, .gal-…)
 */
import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Roll } from "@/lib/types";
import { frameLabel, photoAlt } from "./Negative";

const MAX_PER_ROW = 3;
/** Wider than this, a photo on its own is too big a print: rows of 2–3 are preferred. */
const PAIR_UP_WIDTH = 700;

/**
 * Split photos (by aspect ratio) into rows of 1–MAX_PER_ROW, choosing the
 * breaks whose row heights come closest overall to `target` (and, on a wide
 * wall, with as few photos alone in a row as possible). A row that fills
 * `width` is `(width - gaps) / (sum of its aspect ratios)` tall.
 */
function rowsFor(ratios: number[], width: number, target: number, gap: number) {
  const n = ratios.length;
  const cost = Array<number>(n + 1).fill(Infinity);
  const from = Array<number>(n + 1).fill(0);
  cost[0] = 0;
  for (let end = 1; end <= n; end++) {
    let sum = 0;
    for (let count = 1; count <= Math.min(width > PAIR_UP_WIDTH ? MAX_PER_ROW : 2, end); count++) {
      const start = end - count;
      sum += ratios[start];
      const height = (width - gap * (count - 1)) / sum;
      // too tall and too short count the same (it's the ratio that matters)
      const alone = count === 1 && width > PAIR_UP_WIDTH ? 1 : 0;
      const c = cost[start] + Math.log(height / target) ** 2 + alone;
      if (c < cost[end]) {
        cost[end] = c;
        from[end] = start;
      }
    }
  }
  const rows: number[][] = [];
  for (let end = n; end > 0; end = from[end]) rows.unshift(Array.from({ length: end - from[end] }, (_, i) => from[end] + i));
  return rows;
}

/** Rows aim for about half the screen's height; on a narrow wall (a phone), one landscape or two portraits across. */
const targetHeight = (width: number, screenHeight: number) => (width > PAIR_UP_WIDTH ? Math.min(screenHeight * 0.55, width * 0.45) : width * 0.7);

type Wall = { width: number; screenHeight: number; gap: number };
// until the page has measured itself: a typical laptop
const GUESS: Wall = { width: 1300, screenHeight: 860, gap: 16 };

export function PhotoGallery({ roll, onOpen }: { roll: Roll; onOpen: (index: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [wall, setWall] = useState<Wall>(GUESS);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const gap = parseFloat(getComputedStyle(el).rowGap) || GUESS.gap;
      setWall({ width: el.clientWidth, screenHeight: innerHeight, gap });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const ratios = roll.photos.map((p) => p.width / p.height);
  const rows = rowsFor(ratios, wall.width, targetHeight(wall.width, wall.screenHeight), wall.gap);

  return (
    <div className="gallery" ref={ref}>
      {rows.map((row) => {
        const sum = row.reduce((s, i) => s + ratios[i], 0);
        const height = (wall.width - wall.gap * (row.length - 1)) / sum;
        return (
          <div key={row[0]} className="gal-row">
            {row.map((i) => {
              const p = roll.photos[i];
              const label = frameLabel(p, i);
              return (
                <button
                  key={p._id}
                  type="button"
                  className="gal-print"
                  data-index={i}
                  style={{ "--ar": ratios[i], background: p.tone } as CSSProperties}
                  onClick={() => onOpen(i)}
                  aria-label={`View full screen: ${photoAlt(p, roll.name, label)}`}
                >
                  <Image src={p.src} alt="" fill sizes={`${Math.round(height * ratios[i])}px`} />
                  <span className="gal-label" aria-hidden="true">
                    <span className="cap">{label}</span>
                    {p.title && <span className="gal-title">{p.title}</span>}
                  </span>
                </button>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
