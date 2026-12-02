"use client";

/**
 * Add / edit a roll of film: its name, the film stock (picked from
 * lib/filmStocks.ts: it sets the canister on the site and is printed along
 * the film's edge), camera, place, date and notes. New rolls start as
 * drafts; tick Published once its photos are captioned.
 */
import { useActionState } from "react";
import { FILM_STOCKS } from "@/lib/filmStocks";
import { saveRoll } from "../_actions/photos";
import type { FormState } from "../_actions/shared";

type Initial = { id?: string; slug: string; name: string; stock: string; camera?: string; location?: string; date?: string; notes?: string; published: boolean };

export function RollForm({ initial }: { initial: Initial }) {
  const editing = !!initial.id;
  const [state, action, pending] = useActionState<FormState, FormData>(saveRoll, {});

  return (
    <form action={action} className="admin-form" key={initial.id ?? "new"}>
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <div className="admin-row">
        <label>
          <span className="cap">Name</span>
          <input name="name" defaultValue={initial.name} placeholder="Getty Center" required />
        </label>
        <label>
          <span className="cap">Film stock</span>
          <select name="stock" defaultValue={initial.stock || FILM_STOCKS[0].name} required>
            {FILM_STOCKS.map((s) => (
              <option key={s.name}>{s.name}</option>
            ))}
            {/* a stock that isn't in the list any more (e.g. imported with pnpm photos) stays pickable */}
            {initial.stock && !FILM_STOCKS.some((s) => s.name === initial.stock) && <option>{initial.stock}</option>}
          </select>
          <small className="admin-hint">Sets the canister on the site. To add a stock, add it to src/lib/filmStocks.ts.</small>
        </label>
      </div>
      <div className="admin-row">
        <label>
          <span className="cap">Place (optional)</span>
          <input name="location" defaultValue={initial.location} placeholder="Brentwood, Los Angeles" />
        </label>
        <label>
          <span className="cap">Date (optional)</span>
          <input name="date" defaultValue={initial.date} placeholder="Nov 2026" />
        </label>
      </div>
      <div className="admin-row">
        <label>
          <span className="cap">Camera (optional)</span>
          <input name="camera" defaultValue={initial.camera} placeholder="Nikon FM2, 50mm f/1.8" />
        </label>
        <label>
          <span className="cap">Link name</span>
          <input name="slug" defaultValue={initial.slug} placeholder="made from the name" />
          <small className="admin-hint">The roll&apos;s link: /photos#{initial.slug || "getty-center"}</small>
        </label>
      </div>
      <label>
        <span className="cap">Notes (optional)</span>
        <textarea name="notes" rows={3} defaultValue={initial.notes} placeholder="A line or two about the roll, shown above its contact sheet." />
      </label>
      <label className="admin-check">
        <input type="checkbox" name="published" defaultChecked={initial.published} />
        <span className="cap">Published (shown on the site)</span>
      </label>
      {state.error && <p className="admin-error">{state.error}</p>}
      <div className="admin-actions">
        <button className="btn solid" disabled={pending}>
          {pending ? "Saving…" : editing ? "Save roll" : "Create roll"}
        </button>
      </div>
    </form>
  );
}
