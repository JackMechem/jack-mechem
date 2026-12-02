"use client";

/**
 * Browser-side upload helpers for the admin forms (uploading needs Vercel Blob),
 * plus measuring and shrinking photos for /admin/photos (which upload to
 * Convex file storage instead, see AddPhotos).
 */

/** Upload a file straight from the browser to Vercel Blob. Returns its public URL. */
export async function uploadFile(file: Blob, pathname: string, onProgress?: (pct: number) => void) {
  const { upload } = await import("@vercel/blob/client");
  try {
    const res = await upload(pathname, file, {
      access: "public",
      handleUploadUrl: "/admin/upload",
      multipart: file.size > 50 * 1024 * 1024,
      onUploadProgress: (p) => onProgress?.(p.percentage),
    });
    return res.url;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    throw new Error(msg.replace(/^Vercel Blob: /, ""));
  }
}

/**
 * Grab a frame from a local video file as a JPEG, for the clip's preview image.
 * Returns null if this browser can't decode the video (e.g. iPhone HEVC in Chrome),
 * which also means the video won't play on the site in that browser.
 */
export async function posterFromVideo(file: File): Promise<Blob | null> {
  const url = URL.createObjectURL(file);
  const v = document.createElement("video");
  v.muted = true;
  v.playsInline = true;
  v.preload = "auto";
  v.src = url;
  const once = (ev: string) =>
    new Promise<boolean>((resolve) => {
      const done = (ok: boolean) => () => resolve(ok);
      v.addEventListener(ev, done(true), { once: true });
      v.addEventListener("error", done(false), { once: true });
      setTimeout(done(false), 15000);
    });
  try {
    if (!(await once("loadeddata")) || !v.videoWidth) return null;
    v.currentTime = Math.min(5, v.duration * 0.1 || 0);
    if (!(await once("seeked"))) return null;
    const w = Math.min(1280, v.videoWidth);
    const c = document.createElement("canvas");
    c.width = w;
    c.height = Math.round((v.videoHeight * w) / v.videoWidth);
    c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height);
    return await new Promise((resolve) => c.toBlob(resolve, "image/jpeg", 0.82));
  } finally {
    URL.revokeObjectURL(url);
  }
}

export const safeName = (name: string) =>
  name.toLowerCase().replace(/\.[a-z0-9]+$/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "file";

/** What the site needs to know about a photo: its size and average colour (shown while it loads). */
export type ImageInfo = { width: number; height: number; tone: string };

/** Load an image (a URL or a picked file) and measure it. */
export async function inspectImage(source: string | Blob): Promise<ImageInfo> {
  const url = typeof source === "string" ? source : URL.createObjectURL(source);
  try {
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => {
      throw new Error(`Couldn't load ${typeof source === "string" ? source : "that image"}. Check the path.`);
    });
    const c = document.createElement("canvas");
    c.width = c.height = 1;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(img, 0, 0, 1, 1); // the browser averages it down to one pixel
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
    const tone = "#" + [r, g, b].map((n) => n.toString(16).padStart(2, "0")).join("");
    return { width: img.naturalWidth, height: img.naturalHeight, tone };
  } finally {
    if (typeof source !== "string") URL.revokeObjectURL(url);
  }
}

/**
 * Shrink a photo to at most `longSide` px on its long side, as a JPEG, before
 * uploading (full-size scans are far bigger than the site ever shows).
 * Smaller images are re-encoded at the same size.
 */
export async function shrinkImage(file: File, longSide = 2400, quality = 0.86): Promise<Blob> {
  const bitmap = await createImageBitmap(file); // respects the photo's rotation
  const scale = Math.min(1, longSide / Math.max(bitmap.width, bitmap.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bitmap.width * scale);
  c.height = Math.round(bitmap.height * scale);
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, c.width, c.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => c.toBlob(resolve, "image/jpeg", quality));
  if (!blob) throw new Error(`Couldn't read ${file.name}`);
  return blob;
}
