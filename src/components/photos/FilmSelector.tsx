"use client";

/**
 * The film under the photo viewer: the whole roll as one strip of film,
 * scrolling sideways, with the frame on show highlighted. Clicking a frame
 * shows it. Keeps the current frame in view (scrolling the strip only,
 * never the page).
 * Used by PhotoViewer. Styles: styles/photos.css (.selector)
 */
import { useEffect, useRef } from "react";
import type { Roll } from "@/lib/types";
import { Negative, frameLabel, showStock } from "./Negative";

const MAX_H = 84; // tallest a frame is drawn here (styles/photos.css, .film--selector --h)

export function FilmSelector({ roll, index, onIndex }: { roll: Roll; index: number; onIndex: (i: number) => void }) {
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scroller.current;
    const frame = el?.querySelector<HTMLElement>(".neg[aria-current]");
    if (el && frame) el.scrollTo({ left: frame.offsetLeft - (el.clientWidth - frame.offsetWidth) / 2, behavior: "smooth" });
  }, [index, roll]);

  return (
    <div className="selector" ref={scroller} role="group" aria-label={`Frames on ${roll.name}`}>
      <div className="film film--selector">
        {roll.photos.map((p, i) => (
          <Negative
            key={p._id}
            photo={p}
            label={frameLabel(p, i)}
            rollName={roll.name}
            stock={showStock(p, i) ? roll.stock : undefined}
            maxHeight={MAX_H}
            current={i === index}
            onOpen={() => onIndex(i)}
          />
        ))}
      </div>
    </div>
  );
}
