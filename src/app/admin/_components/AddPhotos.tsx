"use client";

/**
 * Add photos to the end of a roll by uploading them to Convex file storage.
 * Each photo is shrunk to 4000px on its long side in the browser first
 * (full-size scans are fine to pick) and measured (size and average colour)
 * before saving. For a whole roll from a folder, `pnpm photos` (README) also
 * trims scan borders.
 */
import { useActionState, useState } from "react";
import { addPhotos, photoUploadUrl } from "../_actions/photos";
import type { FormState } from "../_actions/shared";
import { inspectImage, safeName, shrinkImage } from "../_lib/upload";

/** Upload one image to Convex file storage; returns its storage id. */
async function upload(image: Blob) {
  const res = await fetch(await photoUploadUrl(), { method: "POST", headers: { "Content-Type": image.type }, body: image });
  if (!res.ok) throw new Error(`Upload failed (${res.status}). Try again.`);
  return ((await res.json()) as { storageId: string }).storageId;
}

export function AddPhotos({ roll }: { roll: string }) {
  const [files, setFiles] = useState<File[]>([]);
  const [status, setStatus] = useState("");

  async function prepare() {
    const photos = [];
    for (const [i, file] of files.entries()) {
      const n = `${i + 1} of ${files.length}`;
      setStatus(`Shrinking ${n}…`);
      const image = await shrinkImage(file, 4000, 0.9);
      const info = await inspectImage(image);
      setStatus(`Uploading ${n}…`);
      photos.push({ file: await upload(image), name: safeName(file.name), ...info });
    }
    return photos;
  }

  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, form) => {
    try {
      form.set("photos", JSON.stringify(await prepare()));
    } catch (e) {
      return { error: e instanceof Error ? e.message : "Upload failed" };
    } finally {
      setStatus("");
    }
    // outside the try: on success addPhotos redirects, which works by throwing
    setStatus("Saving…");
    return addPhotos(prev, form);
  }, {});

  const count = files.length;

  return (
    <form action={action} className="admin-form">
      <input type="hidden" name="roll" value={roll} />
      <label>
        <span className="cap">Photos</span>
        <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(e) => setFiles([...(e.target.files ?? [])])} />
        <small className="admin-hint">JPEG, PNG or WebP. Full-size scans are fine: they&apos;re shrunk to 4000px before uploading.</small>
      </label>
      {state.error && <p className="admin-error">{state.error}</p>}
      <div className="admin-actions">
        <button className="btn solid" disabled={pending || !count}>
          {pending ? status || "Working…" : `+ Add ${count || ""} photo${count === 1 ? "" : "s"}`}
        </button>
      </div>
    </form>
  );
}
