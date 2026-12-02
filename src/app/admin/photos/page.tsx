/**
 * /admin/photos: the rolls of film. Reorder and delete them, open one to add
 * and caption its photos (/admin/photos/<id>), or start a new one.
 */
import Link from "next/link";
import { api } from "@convex/_generated/api";
import { isAdmin } from "@/lib/auth";
import { adminSecret, convex } from "@/lib/convex-admin";
import { deleteRoll, moveRoll } from "../_actions/photos";
import { RollForm } from "../_components/RollForm";
import { ConfirmDelete, MoveButtons, Notices } from "../_components/ListControls";
import { Arrow } from "@/components/layout/Arrow";

export default async function PhotosAdmin({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  if (!(await isAdmin())) return null;
  const { saved } = await searchParams;
  const rolls = await convex()
    .query(api.rolls.all, { secret: adminSecret() })
    .catch(() => null);

  return (
    <>
      <Notices saved={!!saved} error={rolls ? undefined : "Couldn't reach Convex."} />
      <h2 className="cap">Rolls ({rolls?.length ?? 0})</h2>
      {!rolls?.length ? (
        <p className="admin-empty">No rolls yet. Start one below, or import a folder of scans with pnpm photos (see the README).</p>
      ) : (
        <ul className="admin-list">
          {rolls.map((r, i) => (
            <li key={r._id}>
              <div>
                <b>{r.name}</b> {!r.published && <span className="admin-badge">Draft</span>}
                <div>
                  <small>
                    {r.stock} · {r.count} photo{r.count === 1 ? "" : "s"}
                  </small>
                </div>
              </div>
              <div className="admin-actions">
                <MoveButtons action={moveRoll} id={r._id} index={i} count={rolls.length} label="roll" />
                <Link className="btn" href={`/admin/photos/${r._id}`}>
                  Photos &amp; captions
                </Link>
                {r.published && (
                  <a className="btn" href={`/photos#${r.slug}`} target="_blank">
                    View <Arrow dir="out" />
                  </a>
                )}
                <ConfirmDelete action={deleteRoll} id={r._id} label={r.count ? `Yes, delete it and its ${r.count} photos` : "Yes, delete"} />
              </div>
            </li>
          ))}
        </ul>
      )}

      <h2 className="cap">New roll</h2>
      <RollForm initial={{ slug: "", name: "", stock: "", published: false }} />
    </>
  );
}
