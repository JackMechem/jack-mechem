/**
 * One frame of film: the photo in a strip of black film with sprocket holes
 * and the edge print (frame number, ▸ half-frame mark and the film stock).
 * Its height comes from the --h set on the surrounding .film.
 *
 * Usually a button (opens or picks the photo), or a link when given `href`.
 * `still` draws it as a plain picture instead, for film inside something
 * already clickable (the film pulled out of a canister).
 * Used by PhotoLibrary, FilmStrip, FilmSelector and CanisterShelf.
 * Styles: styles/photos.css (.neg-…)
 */
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import type { Photo } from "@/lib/types";

/** The number printed next to a frame: its own (e.g. "14A") or its position on the roll. */
export const frameLabel = (photo: Photo, index: number) => photo.frame || String(index + 1);

/** Whether a frame carries the film stock in its edge print: wide frames always, narrow ones now and then (it doesn't fit beside the number on every one). */
export const showStock = (photo: Photo, index: number) => photo.width >= photo.height || index % 3 === 0;

/** What a screen reader hears for a photo. */
export const photoAlt = (photo: Photo, rollName: string, label: string) => photo.alt || photo.title || `${rollName}, frame ${label}`;

type Props = {
  photo: Photo;
  label: string;
  rollName: string;
  /** printed on the edge (see showStock) */
  stock?: string;
  /** the tallest the frame is drawn, in px, so the right size of image is loaded */
  maxHeight: number;
  onOpen?: () => void;
  /** a link instead of a button (FilmStrip: to the photo on /photos) */
  href?: string;
  /** the photo showing in the viewer above (FilmSelector) */
  current?: boolean;
  /** a repeat of a frame for the looping strip: skipped by keyboard and screen readers */
  repeat?: boolean;
  /** not clickable: a picture only (see above) */
  still?: boolean;
};

export function Negative({ photo, label, rollName, stock, maxHeight, onOpen, href, current, repeat, still }: Props) {
  const ratio = photo.width / photo.height;
  const inner = (
    <>
      <span className="neg-pic">
        <Image src={photo.src} alt={still ? "" : photoAlt(photo, rollName, label)} fill sizes={`${Math.ceil(maxHeight * ratio)}px`} />
      </span>
      <span className="neg-edge" aria-hidden="true">
        <span>{label}</span>
        <span>▸{label}A</span>
        {stock && <span className="neg-stock">{stock}</span>}
      </span>
    </>
  );
  const style = { "--ar": ratio, "--tone": photo.tone } as CSSProperties;

  if (still) return <span className="neg" style={style}>{inner}</span>;
  if (href)
    return (
      <Link className="neg" style={style} href={href} tabIndex={repeat ? -1 : undefined} aria-hidden={repeat || undefined}>
        {inner}
      </Link>
    );
  return (
    <button
      type="button"
      className="neg"
      style={style}
      onClick={onOpen}
      aria-current={current || undefined}
      tabIndex={repeat ? -1 : undefined}
      aria-hidden={repeat || undefined}
    >
      {inner}
    </button>
  );
}
