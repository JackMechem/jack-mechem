/**
 * Photos: the frames on a roll (see rolls.ts), managed at /admin/photos/<roll id>.
 * The images are in Convex file storage: uploaded to a URL from uploadUrl,
 * then added with `add`; `src` is the stored file's URL. The public site
 * reads them through rolls:library.
 */
import { ConvexError, v } from "convex/values";
import { mutation, type MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { assertAdmin, direction, moveInOrder, nextOrder, text } from "./helpers";

/** The public URL of an uploaded file. */
async function fileUrl(ctx: MutationCtx, file: Id<"_storage">) {
  const src = await ctx.storage.getUrl(file);
  if (!src) throw new ConvexError("That upload didn't arrive. Try again.");
  return src;
}

/** A URL to upload one image to (POST the file to it; the reply has its storageId). */
export const uploadUrl = mutation({
  args: { secret: v.string() },
  handler: async (ctx, { secret }) => {
    assertAdmin(secret);
    return await ctx.storage.generateUploadUrl();
  },
});

/** What the admin form edits; the image itself (file, size, tone) is set when the photo is added. */
const details = {
  title: v.optional(v.string()),
  caption: v.optional(v.string()),
  alt: v.optional(v.string()),
  frame: v.optional(v.string()),
  featured: v.boolean(),
};

const cleanDetails = (p: { title?: string; caption?: string; alt?: string; frame?: string; featured: boolean }) => ({
  title: text(p.title, "Title", { max: 80 }),
  caption: text(p.caption, "Caption", { max: 600 }),
  alt: text(p.alt, "Description", { max: 300 }),
  frame: text(p.frame, "Frame number", { max: 6 }),
  featured: p.featured,
});

const image = { file: v.id("_storage"), name: v.optional(v.string()), width: v.number(), height: v.number(), tone: v.optional(v.string()) };
const cleanTone = (tone?: string) => (/^#[0-9a-f]{6}$/i.test(tone ?? "") ? tone : undefined);

/** Add uploaded photos to the end of a roll (several at once when uploading a batch). */
export const add = mutation({
  args: {
    secret: v.string(),
    roll: v.id("rolls"),
    photos: v.array(v.object({ ...image, title: v.optional(v.string()) })),
  },
  handler: async (ctx, { secret, roll, photos }) => {
    assertAdmin(secret);
    let order = await nextOrder(ctx, "photos");
    for (const p of photos) {
      await ctx.db.insert("photos", {
        roll,
        file: p.file,
        src: await fileUrl(ctx, p.file),
        name: text(p.name, "File name", { max: 80 }),
        width: Math.round(p.width),
        height: Math.round(p.height),
        tone: cleanTone(p.tone),
        title: text(p.title, "Title", { max: 80 }),
        featured: false,
        order: order++,
      });
    }
  },
});

export const update = mutation({
  args: { secret: v.string(), id: v.id("photos"), roll: v.id("rolls"), ...details },
  handler: async (ctx, { secret, id, roll, ...p }) => {
    assertAdmin(secret);
    const before = await ctx.db.get(id);
    // moving to another roll: it goes to the end of that roll
    const order = before && before.roll !== roll ? await nextOrder(ctx, "photos") : undefined;
    await ctx.db.patch(id, { ...cleanDetails(p), roll, ...(order !== undefined && { order }) });
  },
});

/** Swap a photo's image for a newly uploaded one (keeps its title, caption, place on the roll). */
export const replaceImage = mutation({
  args: { secret: v.string(), id: v.id("photos"), ...image },
  handler: async (ctx, { secret, id, file, name, width, height, tone }) => {
    assertAdmin(secret);
    const before = await ctx.db.get(id);
    if (!before) throw new ConvexError("That photo doesn't exist any more");
    await ctx.db.patch(id, { file, src: await fileUrl(ctx, file), name: text(name, "File name", { max: 80 }) ?? before.name, width: Math.round(width), height: Math.round(height), tone: cleanTone(tone) });
    if (before.file) await ctx.storage.delete(before.file);
  },
});

/** Delete a photo and its image. */
export const remove = mutation({
  args: { secret: v.string(), id: v.id("photos") },
  handler: async (ctx, { secret, id }) => {
    assertAdmin(secret);
    const p = await ctx.db.get(id);
    if (!p) return;
    await ctx.db.delete(id);
    if (p.file) await ctx.storage.delete(p.file);
  },
});

/** Admin: move a photo earlier / later on its roll. */
export const move = mutation({
  args: { secret: v.string(), id: v.id("photos"), dir: direction },
  handler: async (ctx, { secret, id, dir }) => {
    assertAdmin(secret);
    await moveInOrder(ctx, "photos", id, dir, (a, b) => a.roll === b.roll);
  },
});
