"use client";

/**
 * /photos: the rolls as film canisters on a light table (CanisterShelf);
 * picking one shows that roll underneath: its header (number, name, film,
 * place, date, notes) and its photos as a gallery of large prints
 * (PhotoGallery). Clicking a print opens it full screen in the loupe, with
 * the roll as a strip of film to flip through (PhotoViewer).
 *
 * The address follows along: #<roll slug> picks a roll, and while a photo
 * is open full screen it's #<roll slug>/<frame>. Arriving at either (the
 * home page's film strip links here that way) shows the roll's gallery,
 * scrolled to that photo with a brief highlight; nothing opens by itself.
 * Styles: styles/photos.css (.roll-…, .cans, .gallery, .pv-…, .loupe)
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { pad2 } from "@/lib/format";
import type { Roll } from "@/lib/types";
import { CanisterShelf } from "./CanisterShelf";
import { Loupe, type LoupeAt } from "./Loupe";
import { frameLabel } from "./Negative";
import { PhotoGallery } from "./PhotoGallery";

export function PhotoLibrary({ rolls }: { rolls: Roll[] }) {
  const [at, setAt] = useState<LoupeAt>({ roll: 0, index: 0 });
  const [full, setFull] = useState(false);
  const section = useRef<HTMLElement>(null);

  /** Scroll the gallery to a print (once the roll's gallery has been laid out), and if asked, light it up briefly. */
  const scrollToPrint = useCallback((index: number, flash = false) => {
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const print = document.querySelector<HTMLElement>(`.gal-print[data-index="${index}"]`);
        if (!print) return;
        print.scrollIntoView({ block: "center" });
        if (!flash) return;
        print.dataset.found = "";
        setTimeout(() => delete print.dataset.found, 2200);
      }),
    );
  }, []);

  // on arrival: the roll in the address, scrolled to its gallery or to the photo named there.
  // This also runs when coming back to a /photos that Next kept in memory, whose address Next may then
  // have glued onto the new one (/photos#getty-center/3#nashville/2), so only the last # part counts.
  useEffect(() => {
    const href = location.href;
    const hash = href.includes("#") ? decodeURIComponent(href.slice(href.lastIndexOf("#") + 1)) : "";
    const [slug, frame] = hash.split("/");
    const r = rolls.findIndex((x) => x.slug === slug);
    if (r < 0) return;
    const i = frame ? rolls[r].photos.findIndex((p, j) => frameLabel(p, j) === frame) : -1;
    history.replaceState(null, "", `#${slug}`);
    requestAnimationFrame(() => {
      setAt({ roll: r, index: Math.max(i, 0) });
      setFull(false);
      if (i >= 0) scrollToPrint(i, true);
      else section.current?.scrollIntoView({ block: "start" });
    });
  }, [rolls, scrollToPrint]);

  /**
   * Show a photo full screen (or close it with null), keeping the address in step without adding
   * history entries. On closing, the gallery scrolls to the photo that was showing.
   */
  const show = useCallback(
    (next: LoupeAt | null) => {
      const r = rolls[(next ?? at).roll];
      if (next) setAt(next);
      setFull(!!next);
      history.replaceState(null, "", next ? `#${r.slug}/${frameLabel(r.photos[next.index], next.index)}` : `#${r.slug}`);
      if (!next) scrollToPrint(at.index);
    },
    [rolls, at, scrollToPrint],
  );

  const roll = rolls[at.roll];
  if (!roll) return null;

  return (
    <>
      <div className="lighttable lighttable--cans">
        <CanisterShelf
          rolls={rolls}
          selected={at.roll}
          onSelect={(r) => {
            setAt({ roll: r, index: 0 });
            history.replaceState(null, "", `#${rolls[r].slug}`);
          }}
        />
      </div>

      <section className="roll" aria-label={roll.name} ref={section}>
        <header className="roll-head">
          <div>
            <span className="cap">Roll {pad2(at.roll + 1)}</span>
            <h2>{roll.name}</h2>
          </div>
          <div className="roll-side">
            <p className="cap roll-meta">
              {[roll.stock, roll.camera, roll.location, roll.date].filter(Boolean).join(" · ")}
              <br />
              {pad2(roll.photos.length)} frames
            </p>
          </div>
        </header>
        {roll.notes && <p className="roll-notes">{roll.notes}</p>}

        <div className="lighttable">
          <PhotoGallery roll={roll} onOpen={(index) => show({ roll: at.roll, index })} />
        </div>
      </section>

      <Loupe rolls={rolls} at={full ? at : null} onChange={show} />
    </>
  );
}
