"use client";

/**
 * Edit one photo: title, caption, screen-reader description, frame number,
 * whether it's in the home page's film strip, and which roll it's on.
 * "Save & next" saves and opens the next photo on the roll, for captioning a
 * whole roll in one go.
 */
import Link from "next/link";
import { useActionState } from "react";
import { savePhoto } from "../_actions/photos";
import type { FormState } from "../_actions/shared";

type Initial = { id: string; roll: string; src: string; title?: string; caption?: string; alt?: string; frame?: string; featured: boolean };

type Props = {
  initial: Initial;
  /** the photo's position on its roll, shown as its frame number when it has none of its own */
  position: number;
  nextId?: string;
  rolls: { id: string; name: string }[];
};

export function PhotoForm({ initial, position, nextId, rolls }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(savePhoto, {});

  return (
    <form action={action} className="admin-form admin-photo-form" key={initial.id}>
      <input type="hidden" name="id" value={initial.id} />
      <input type="hidden" name="currentRoll" value={initial.roll} />
      {/* eslint-disable-next-line @next/next/no-img-element -- admin preview */}
      <img src={initial.src} alt="" className="admin-photo-preview" />
      <div className="admin-photo-fields">
        <label>
          <span className="cap">Title (optional)</span>
          <input name="title" defaultValue={initial.title} placeholder="Golden hour over Century City" autoFocus />
        </label>
        <label>
          <span className="cap">Caption (optional)</span>
          <textarea name="caption" rows={4} defaultValue={initial.caption} placeholder="What was happening, what you were going for…" />
        </label>
        <label>
          <span className="cap">Description (for screen readers)</span>
          <input name="alt" defaultValue={initial.alt} placeholder="The skyline of Century City at sunset, seen from the hills" />
          <small className="admin-hint">What&apos;s in the picture. Empty: the title is used.</small>
        </label>
        <div className="admin-row">
          <label>
            <span className="cap">Frame number</span>
            <input name="frame" defaultValue={initial.frame} placeholder={String(position)} />
            <small className="admin-hint">As printed on the negative, e.g. 14A. Empty: its position.</small>
          </label>
          <label>
            <span className="cap">Roll</span>
            <select name="roll" defaultValue={initial.roll}>
              {rolls.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="admin-check">
          <input type="checkbox" name="featured" defaultChecked={initial.featured} />
          <span className="cap">On the home page (in the film strip)</span>
        </label>
        {state.error && <p className="admin-error">{state.error}</p>}
        <div className="admin-actions">
          <button className="btn solid" disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </button>
          {nextId && (
            <button className="btn" name="next" value={nextId} disabled={pending}>
              Save & next
            </button>
          )}
          <Link className="btn" href={`/admin/photos/${initial.roll}#p-${initial.id}`}>
            Cancel
          </Link>
        </div>
      </div>
    </form>
  );
}
