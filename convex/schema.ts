/**
 * The database tables. Changing this file changes the types used across the
 * site (src/lib/types.ts). After editing, run `npx convex dev` (development)
 * and `npx convex deploy` (production) so the deployments match.
 */
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  gigs: defineTable({
    /** local (Los Angeles) calendar date, YYYY-MM-DD */
    date: v.string(),
    /** free text, e.g. "8 PM" or "8–11 PM" */
    time: v.optional(v.string()),
    act: v.string(),
    venue: v.string(),
    city: v.string(),
    url: v.optional(v.string()),
  }).index("by_date", ["date"]),

  projects: defineTable({
    slug: v.string(),
    name: v.string(),
    /** catalogue number on the sleeve, e.g. "FMT-001" */
    cat: v.string(),
    years: v.string(),
    kind: v.string(),
    stack: v.array(v.string()),
    summary: v.string(),
    /** screenshot URL: a /public path or a Vercel Blob URL */
    image: v.optional(v.string()),
    imageNote: v.optional(v.string()),
    /** extra screenshots shown on the case study page */
    gallery: v.optional(v.array(v.object({ src: v.string(), caption: v.optional(v.string()) }))),
    sideA: v.array(v.string()),
    sideB: v.array(v.string()),
    links: v.array(v.object({ label: v.string(), href: v.string() })),
    /** the case study, in Markdown */
    body: v.string(),
    published: v.boolean(),
    /** which crate (category) it sits in; none = the "Other" crate */
    crate: v.optional(v.id("crates")),
    /** position, lowest first (compared within a crate) */
    order: v.number(),
  })
    .index("by_slug", ["slug"])
    .index("by_order", ["order"]),

  crates: defineTable({
    name: v.string(),
    order: v.number(),
  }).index("by_order", ["order"]),

  clips: defineTable({
    src: v.string(),
    poster: v.optional(v.string()),
    title: v.string(),
    detail: v.string(),
    alt: v.string(),
    /** who filmed it, e.g. "@jizzrael", and a link to them */
    credit: v.optional(v.string()),
    creditUrl: v.optional(v.string()),
    order: v.number(),
  }).index("by_order", ["order"]),

  /** a roll of film: a set of photos shown together as one contact sheet */
  rolls: defineTable({
    slug: v.string(),
    name: v.string(),
    /** printed along the film's edge, e.g. "Kodak Gold 200" */
    stock: v.string(),
    camera: v.optional(v.string()),
    location: v.optional(v.string()),
    /** free text, e.g. "Nov 2026" */
    date: v.optional(v.string()),
    notes: v.optional(v.string()),
    published: v.boolean(),
    order: v.number(),
  })
    .index("by_slug", ["slug"])
    .index("by_order", ["order"]),

  photos: defineTable({
    roll: v.id("rolls"),
    /** the image in Convex file storage (deleted along with the photo) */
    file: v.optional(v.id("_storage")),
    /** where the image is served from: the stored file's URL */
    src: v.string(),
    /** the scan's file name, e.g. "dsc-0302" (pnpm photos skips ones already on the roll) */
    name: v.optional(v.string()),
    width: v.number(),
    height: v.number(),
    /** average colour (#rrggbb), shown while the image loads */
    tone: v.optional(v.string()),
    title: v.optional(v.string()),
    caption: v.optional(v.string()),
    alt: v.optional(v.string()),
    /** the number on the film's edge, e.g. "14A"; empty = its position on the roll */
    frame: v.optional(v.string()),
    /** shown in the film strip on the home page */
    featured: v.boolean(),
    /** position within its roll, lowest first */
    order: v.number(),
  }).index("by_roll", ["roll", "order"]),
});
