"use client";

/**
 * A photo viewed full screen (inside the Loupe): the photo as a print, its
 * notes beside it (title, caption, roll, frame, film, camera, place, date)
 * and the whole roll as a strip of film underneath to pick from
 * (FilmSelector). ← / → or a swipe flips through the roll; "Close" or a click
 * around the photo calls onClose. Always dark, whatever the site theme.
 *
 * The photo is loaded at high quality (90, see next.config.js) and larger
 * than it's shown (SIZES), up to the scan's full resolution.
 * Styles: styles/photos.css (.pv-…)
 */
import Image from "next/image";
import { useCallback, useEffect, useRef, type CSSProperties } from "react";
import { pad2 } from "@/lib/format";
import type { Roll } from "@/lib/types";
import { useSwipe } from "@/hooks/useSwipe";
import { Arrow } from "@/components/layout/Arrow";
import { FilmSelector } from "./FilmSelector";
import { frameLabel, photoAlt } from "./Negative";

const Chevron = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="square" />
  </svg>
);

// Asks for about 1.5× the size the photo is shown at, so it stays crisp (a big screen or a 2× display gets the full scan).
const SIZES = "(max-width: 980px) 150vw, calc((100vw - 400px) * 1.5)";
const QUALITY = 90;

type Props = {
  roll: Roll;
  rollNo: number;
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
};

export function PhotoViewer({ roll, rollNo, index, onIndex, onClose }: Props) {
  const stage = useRef<HTMLDivElement>(null);
  const count = roll.photos.length;
  const photo = roll.photos[index];

  const step = useCallback((dir: 1 | -1) => count > 1 && onIndex((index + dir + count) % count), [index, count, onIndex]);
  useSwipe(stage, step, count > 1);

  // the arrow keys work anywhere
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [step]);

  if (!photo) return null;
  const label = frameLabel(photo, index);
  const facts = [
    ["Film", roll.stock],
    ["Camera", roll.camera],
    ["Place", roll.location],
    ["Date", roll.date],
  ].filter(([, v]) => v) as [string, string][];
  // the frames either side, loaded in the background so flipping is instant
  const neighbours = count > 1 ? [...new Set([(index + 1) % count, (index - 1 + count) % count])] : [];

  return (
    <div className="pv" data-theme="dark">
      <div className="pv-stage" ref={stage} onClick={(e) => e.target === e.currentTarget && onClose()}>
        <div className="pv-print" style={{ "--ar": photo.width / photo.height, background: photo.tone } as CSSProperties}>
          <Image key={photo.src} src={photo.src} alt={photoAlt(photo, roll.name, label)} fill sizes={SIZES} quality={QUALITY} priority />
        </div>
        {neighbours.map((i) => (
          <div key={roll.photos[i].src} className="pv-preload" aria-hidden="true">
            <Image src={roll.photos[i].src} alt="" fill sizes={SIZES} quality={QUALITY} />
          </div>
        ))}
        {count > 1 && (
          <>
            <button type="button" className="pv-nav prev" onClick={() => step(-1)} aria-label="Previous frame">
              <Chevron d="M15 4 L7 12 L15 20" />
            </button>
            <button type="button" className="pv-nav next" onClick={() => step(1)} aria-label="Next frame">
              <Chevron d="M9 4 L17 12 L9 20" />
            </button>
          </>
        )}
      </div>

      <aside className="pv-notes">
        <div className="pv-top">
          <span className="cap">
            Roll {pad2(rollNo)} · Frame {label}
            <span className="pv-of"> / {count}</span>
          </span>
          <button type="button" className="pv-button cap" onClick={onClose}>
            Close <Arrow dir="close" />
          </button>
        </div>
        <div className="pv-text" aria-live="polite">
          <p className="cap pv-roll">{roll.name}</p>
          {photo.title && <h2>{photo.title}</h2>}
          {photo.caption && <p className="pv-caption">{photo.caption}</p>}
        </div>
        <dl className="pv-facts">
          {facts.map(([k, v]) => (
            <div key={k}>
              <dt className="cap">{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </aside>

      <FilmSelector roll={roll} index={index} onIndex={onIndex} />
    </div>
  );
}
