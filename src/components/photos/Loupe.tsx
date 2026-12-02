"use client";

/**
 * The loupe: a photo full screen, in a native <dialog> (focus, Escape and the
 * backdrop come for free) holding a full-screen PhotoViewer.
 *
 * The owner keeps which photo is open (`at`, null = closed) and gets every
 * change through onChange. Used by PhotoLibrary (/photos).
 * Styles: styles/photos.css (.loupe)
 */
import { useEffect, useRef } from "react";
import type { Roll } from "@/lib/types";
import { PhotoViewer } from "./PhotoViewer";

export type LoupeAt = { roll: number; index: number };

export function Loupe({ rolls, at, onChange }: { rolls: Roll[]; at: LoupeAt | null; onChange: (at: LoupeAt | null) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const roll = at ? rolls[at.roll] : undefined;
  const open = !!roll?.photos[at!.index];

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
    if (!open) return;
    const root = document.documentElement;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = "";
    };
  }, [open]);

  return (
    <dialog ref={dialog} className="loupe" data-theme="dark" aria-label="Photo" onClose={() => onChange(null)}>
      {open && (
        <PhotoViewer
          roll={roll!}
          rollNo={at!.roll + 1}
          index={at!.index}
          onIndex={(index) => onChange({ roll: at!.roll, index })}
          onClose={() => dialog.current?.close()}
        />
      )}
    </dialog>
  );
}
