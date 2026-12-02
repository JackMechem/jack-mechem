/**
 * /admin/photos/<roll id>: one roll. Its details at the top, then its photos
 * in order (reorder, delete, or Edit for title and caption), then a form to
 * add more. ?edit=<photo id> opens that photo's editor above the list.
 */
import Link from "next/link";
import { notFound } from "next/navigation";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { isAdmin } from "@/lib/auth";
import { adminSecret, convex } from "@/lib/convex-admin";
import { pad2 } from "@/lib/format";
import { deletePhoto, movePhoto } from "../../_actions/photos";
import { AddPhotos } from "../../_components/AddPhotos";
import { PhotoForm } from "../../_components/PhotoForm";
import { RollForm } from "../../_components/RollForm";
import { ConfirmDelete, MoveButtons, Notices } from "../../_components/ListControls";
import { Arrow } from "@/components/layout/Arrow";

type Params = { params: Promise<{ id: string }>; searchParams: Promise<{ edit?: string; saved?: string }> };

export default async function RollAdmin({ params, searchParams }: Params) {
  if (!(await isAdmin())) return null;
  const [{ id }, { edit, saved }] = await Promise.all([params, searchParams]);
  const secret = adminSecret();
  const [roll, rolls] = await Promise.all([
    convex()
      .query(api.rolls.get, { secret, id: id as Id<"rolls"> })
      .catch(() => null),
    convex().query(api.rolls.all, { secret }),
  ]);
  if (!roll) notFound();

  const { photos, ...details } = roll;
  const editIndex = edit ? photos.findIndex((p) => p._id === edit) : -1;
  const editing = photos[editIndex];
  const captioned = photos.filter((p) => p.title || p.caption).length;

  return (
    <>
      <Notices saved={!!saved} />
      <p className="admin-back">
        <Link href="/admin/photos" className="cap">
          <Arrow dir="left" /> All rolls
        </Link>
      </p>

      {editing ? (
        <>
          <h2 className="cap">
            {details.name} · frame {editing.frame || editIndex + 1} of {photos.length}
          </h2>
          <PhotoForm
            initial={{ ...editing, id: editing._id, roll: editing.roll }}
            position={editIndex + 1}
            nextId={photos[editIndex + 1]?._id}
            rolls={rolls.map((r) => ({ id: r._id, name: r.name }))}
          />
        </>
      ) : (
        <>
          <h2 className="cap">Roll: {details.name}</h2>
          <RollForm initial={{ ...details, id: details._id }} />
        </>
      )}

      <div className="admin-top admin-photos-head">
        <h2 className="cap">
          Photos ({photos.length}) · {captioned} captioned
        </h2>
        {photos.length > 0 && !editing && (
          <Link className="btn" href={`/admin/photos/${id}?edit=${(photos.find((p) => !p.title && !p.caption) ?? photos[0])._id}`}>
            Caption {captioned < photos.length ? "the next one" : "from the start"} <Arrow />
          </Link>
        )}
      </div>
      {!photos.length ? (
        <p className="admin-empty">No photos on this roll yet. Add some below.</p>
      ) : (
        <ul className="admin-list admin-photos">
          {photos.map((p, i) => (
            <li key={p._id} id={`p-${p._id}`} aria-current={p._id === edit || undefined}>
              <div className="admin-media">
                {/* eslint-disable-next-line @next/next/no-img-element -- small admin thumbnail */}
                <img src={p.src} alt="" loading="lazy" style={{ background: p.tone }} />
                <div>
                  <b>
                    {pad2(i + 1)}
                    {p.frame && ` · ${p.frame}`} {p.title && `· ${p.title}`}
                  </b>
                  {p.featured && <span className="admin-badge">Home page</span>}
                  <div>
                    <small>{p.caption ? (p.caption.length > 90 ? `${p.caption.slice(0, 90)}…` : p.caption) : "No caption yet"}</small>
                  </div>
                </div>
              </div>
              <div className="admin-actions">
                <MoveButtons action={movePhoto} id={p._id} index={i} count={photos.length} label="photo" fields={{ roll: id }} />
                <Link className="btn" href={`/admin/photos/${id}?edit=${p._id}`}>
                  Edit
                </Link>
                <ConfirmDelete action={deletePhoto} id={p._id} fields={{ roll: id }} />
              </div>
            </li>
          ))}
        </ul>
      )}

      <h2 className="cap">Add photos</h2>
      <AddPhotos roll={id} />
    </>
  );
}
