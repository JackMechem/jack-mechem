"use client";

/**
 * The home page's Photos section: one long strip of film across the light
 * table that drifts slowly sideways and loops. It shows the photos marked
 * "On the home page" in /admin/photos (or, if fewer than four are, the first
 * few from each roll). Hovering, touching or focusing it stops the drift and
 * it scrolls by hand; it doesn't drift at all for people who asked for less
 * motion. Clicking a frame goes to its roll on /photos, scrolled to that
 * photo.
 * Styles: styles/photos.css (.strip-…, .film, .neg-…)
 */
import { useEffect, useRef } from "react";
import type { Roll } from "@/lib/types";
import { Negative, frameLabel, showStock } from "./Negative";

const SPEED = 28; // px per second
const MAX_H = 260; // tallest a frame is drawn here (styles/photos.css, .film--strip --h)
const MIN_FEATURED = 4;
const PER_ROLL = 6; // without enough featured photos: this many from each roll

export function FilmStrip({ rolls }: { rolls: Roll[] }) {
  const scroller = useRef<HTMLDivElement>(null);
  const paused = useRef(false);

  const all = rolls.flatMap((roll) => roll.photos.map((photo, index) => ({ photo, roll, index })));
  const featured = all.filter((f) => f.photo.featured);
  const frames = featured.length >= MIN_FEATURED ? featured : all.filter((f) => f.index < PER_ROLL);

  // the drift: the frames are rendered twice, and the scroll jumps back by one copy's width as it passes the end of the first
  useEffect(() => {
    const el = scroller.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let pos = el.scrollLeft;
    let last = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const dt = Math.min(now - last, 100) / 1000;
      last = now;
      const loop = el.scrollWidth / 2;
      if (Math.abs(el.scrollLeft - pos) > 2) pos = el.scrollLeft; // scrolled by hand: carry on from there
      if (!paused.current && !document.hidden) pos += SPEED * dt;
      if (pos >= loop) pos -= loop;
      if (pos < 0) pos += loop;
      if (Math.abs(el.scrollLeft - pos) >= 0.5) el.scrollLeft = pos;
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const pause = (p: boolean) => () => {
    paused.current = p;
  };

  const strip = (repeat: boolean) =>
    frames.map(({ photo, roll, index }) => (
      <Negative
        key={`${repeat ? "r" : ""}${photo._id}`}
        photo={photo}
        label={frameLabel(photo, index)}
        rollName={roll.name}
        stock={showStock(photo, index) ? roll.stock : undefined}
        maxHeight={MAX_H}
        href={`/photos#${roll.slug}/${frameLabel(photo, index)}`}
        repeat={repeat}
      />
    ));

  return (
    <div className="strip">
      <div
        ref={scroller}
        className="strip-scroll"
        onPointerEnter={pause(true)}
        onPointerLeave={pause(false)}
        onFocus={pause(true)}
        onBlur={pause(false)}
        onTouchStart={pause(true)}
        onTouchEnd={() => setTimeout(pause(false), 2500)}
      >
        <div className="film film--strip">
          {strip(false)}
          {strip(true)}
        </div>
      </div>
    </div>
  );
}
