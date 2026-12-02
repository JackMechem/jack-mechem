/**
 * Rolls: rolls of film, each shown as a contact sheet on /photos (managed at
 * /admin/photos). A roll's photos are in photos.ts.
 */
import { ConvexError, v } from "convex/values";
import { mutation, query, type MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { assertAdmin, direction, moveInOrder, nextOrder, text } from "./helpers";

const fields = {
  slug: v.string(),
  name: v.string(),
  stock: v.string(),
  camera: v.optional(v.string()),
  location: v.optional(v.string()),
  date: v.optional(v.string()),
  notes: v.optional(v.string()),
  published: v.boolean(),
};

type RollInput = { slug: string; name: string; stock: string; camera?: string; location?: string; date?: string; notes?: string; published: boolean };

/** Validate and tidy a roll from the admin form. An empty slug is made from the name. */
function clean(r: RollInput) {
  const name = text(r.name, "Name", { required: true, max: 60 })!;
  const slug = (r.slug.trim() || name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (!slug) throw new ConvexError("Slug must have some letters or numbers in it");
  return {
    slug,
    name,
    stock: text(r.stock, "Film stock", { required: true, max: 40 })!,
    camera: text(r.camera, "Camera", { max: 60 }),
    location: text(r.location, "Location", { max: 80 }),
    date: text(r.date, "Date", { max: 40 }),
    notes: text(r.notes, "Notes", { max: 1000 }),
    published: r.published,
  };
}

/** Slugs are the /photos#<slug> link, so they must be unique. */
async function assertSlugFree(ctx: MutationCtx, slug: string, self?: Id<"rolls">) {
  const other = await ctx.db.query("rolls").withIndex("by_slug", (q) => q.eq("slug", slug)).unique();
  if (other && other._id !== self) throw new ConvexError(`Another roll already uses the slug "${slug}"`);
}

/** Public: published rolls in display order, each with its photos in order. */
export const library = query({
  args: {},
  handler: async (ctx) => {
    const rolls = (await ctx.db.query("rolls").withIndex("by_order").order("asc").take(100)).filter((r) => r.published);
    return await Promise.all(
      rolls.map(async (r) => ({
        ...r,
        photos: await ctx.db.query("photos").withIndex("by_roll", (q) => q.eq("roll", r._id)).order("asc").take(200),
      })),
    );
  },
});

/** Admin: every roll (drafts too) with how many photos it has. */
export const all = query({
  args: { secret: v.string() },
  handler: async (ctx, { secret }) => {
    assertAdmin(secret);
    const rolls = await ctx.db.query("rolls").withIndex("by_order").order("asc").take(100);
    const photos = await ctx.db.query("photos").collect();
    return rolls.map((r) => ({ ...r, count: photos.filter((p) => p.roll === r._id).length }));
  },
});

/** Admin: one roll (draft or not) with its photos. */
export const get = query({
  args: { secret: v.string(), id: v.id("rolls") },
  handler: async (ctx, { secret, id }) => {
    assertAdmin(secret);
    const roll = await ctx.db.get(id);
    if (!roll) return null;
    const photos = await ctx.db.query("photos").withIndex("by_roll", (q) => q.eq("roll", id)).order("asc").collect();
    return { ...roll, photos };
  },
});

export const create = mutation({
  args: { secret: v.string(), ...fields },
  handler: async (ctx, { secret, ...r }) => {
    assertAdmin(secret);
    const roll = clean(r);
    await assertSlugFree(ctx, roll.slug);
    return await ctx.db.insert("rolls", { ...roll, order: await nextOrder(ctx, "rolls") });
  },
});

export const update = mutation({
  args: { secret: v.string(), id: v.id("rolls"), ...fields },
  handler: async (ctx, { secret, id, ...r }) => {
    assertAdmin(secret);
    const roll = clean(r);
    await assertSlugFree(ctx, roll.slug, id);
    await ctx.db.patch(id, roll);
  },
});

/** Deletes the roll, its photos and their images. */
export const remove = mutation({
  args: { secret: v.string(), id: v.id("rolls") },
  handler: async (ctx, { secret, id }) => {
    assertAdmin(secret);
    const photos = await ctx.db.query("photos").withIndex("by_roll", (q) => q.eq("roll", id)).collect();
    for (const p of photos) {
      await ctx.db.delete(p._id);
      if (p.file) await ctx.storage.delete(p.file);
    }
    await ctx.db.delete(id);
  },
});

/** Admin: move a roll up / down the page. */
export const move = mutation({
  args: { secret: v.string(), id: v.id("rolls"), dir: direction },
  handler: async (ctx, { secret, id, dir }) => {
    assertAdmin(secret);
    await moveInOrder(ctx, "rolls", id, dir);
  },
});
