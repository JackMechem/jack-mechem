/**
 * The rolls as film canisters standing on a ledge, one per roll, each in its
 * stock's colours with the roll's name on tape (Canister). Its film sticks
 * out of the canister: just the leader at rest, a frame or so on hover, and
 * the first frames of the roll when it's the one picked, pushing its
 * neighbours aside, like pulling a record out of the crate.
 *
 * On /photos (PhotoLibrary) each canister is a button that picks the roll
 * (`onSelect`); on the home page they're links to the roll on /photos.
 * Styles: styles/photos.css (.cans, .can-…)
 */
import Link from "next/link";
import { pad2 } from "@/lib/format";
import type { Roll } from "@/lib/types";
import { Canister } from "./Canister";
import { Negative, frameLabel } from "./Negative";

const SHOWN = 3; // frames on the film pulled out of a canister
const MAX_H = 84; // tallest those frames are drawn (styles/photos.css, .can --h)

type Props = { rolls: Roll[]; selected?: number; onSelect?: (i: number) => void };

export function CanisterShelf({ rolls, selected, onSelect }: Props) {
  return (
    <ul className="cans" aria-label="Rolls of film">
      {rolls.map((roll, i) => {
        const inner = (
          <>
            <span className="can-film" aria-hidden="true">
              <span className="film film--leader">
                {/* the rest of the roll, running back into the canister */}
                <span className="can-tail" />
                {/* frame 1 sits next to the leader, so they run backwards from the canister */}
                {roll.photos
                  .slice(0, SHOWN)
                  .map((p, j) => <Negative key={p._id} photo={p} label={frameLabel(p, j)} rollName={roll.name} maxHeight={MAX_H} still />)
                  .reverse()}
                <span className="can-tongue" />
              </span>
            </span>
            <Canister stock={roll.stock} label={roll.name} />
            <span className="can-caption">
              <span className="cap">Roll {pad2(i + 1)}</span>
              <b>{roll.name}</b>
              <small>
                {roll.stock} · {roll.photos.length} frames
              </small>
            </span>
          </>
        );
        return (
          <li key={roll._id}>
            {onSelect ? (
              <button type="button" className="can" aria-pressed={i === selected} onClick={() => onSelect(i)}>
                {inner}
              </button>
            ) : (
              <Link className="can" href={`/photos#${roll.slug}`}>
                {inner}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}
