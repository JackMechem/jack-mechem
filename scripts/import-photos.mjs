// Adds a roll of film to /photos from a folder of scans.
//
// Each image is cropped to the picture (any plain white border from the scan
// export is trimmed), kept at full resolution (shrunk only if it's over 4000px
// on its long side: the site serves smaller copies where it can), made into a
// high-quality JPEG without its metadata (no GPS), uploaded to Convex file
// storage and added to the roll with its size and average colour. The roll is
// created if there isn't one with that slug yet. Safe to re-run: photos
// already on the roll (same file name) are skipped.
//
//   pnpm photos --roll "Getty Center" --stock "Kodak Gold 200" [--slug getty-center]
//               [--location "Los Angeles"] [--date "Nov 2026"] [--camera "Nikon FM2"]
//               [--publish] [--reverse] <image files…>
//
// Photos go on the roll in file-name order; --reverse for a roll the scanner
// numbered backwards (last frame first).
//
// Then write titles and captions at /admin/photos. Nothing to commit.
// (for production: NEXT_PUBLIC_CONVEX_URL=<prod url> ADMIN_SECRET=<prod secret> node scripts/import-photos.mjs …)
import { basename, extname } from "node:path";
import { parseArgs } from "node:util";
import sharp from "sharp";
import { ConvexHttpClient } from "convex/browser";
import { anyApi as api } from "convex/server";

const LONG_SIDE = 4000;

const { values: opts, positionals: files } = parseArgs({
  allowPositionals: true,
  options: {
    roll: { type: "string" },
    slug: { type: "string" },
    stock: { type: "string" },
    location: { type: "string" },
    date: { type: "string" },
    camera: { type: "string" },
    publish: { type: "boolean", default: false },
    reverse: { type: "boolean", default: false },
  },
});
if (!opts.roll || !files.length) throw new Error('Usage: pnpm photos --roll "Name" --stock "Kodak Gold 200" <files…>');

const { NEXT_PUBLIC_CONVEX_URL: url, ADMIN_SECRET: secret } = process.env;
if (!url || !secret) throw new Error("Set NEXT_PUBLIC_CONVEX_URL and ADMIN_SECRET");
const client = new ConvexHttpClient(url);

/** Upload a JPEG to Convex file storage; returns its storage id. */
async function upload(jpeg) {
  const res = await fetch(await client.mutation(api.photos.uploadUrl, { secret }), { method: "POST", headers: { "Content-Type": "image/jpeg" }, body: jpeg });
  if (!res.ok) throw new Error(`Upload failed: ${res.status} ${await res.text()}`);
  return (await res.json()).storageId;
}

const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const slug = slugify(opts.slug ?? opts.roll);

// the roll: find it by slug, or create it
let roll = (await client.query(api.rolls.all, { secret })).find((r) => r.slug === slug);
if (!roll) {
  if (!opts.stock) throw new Error("A new roll needs --stock (e.g. \"Kodak Gold 200\")");
  const id = await client.mutation(api.rolls.create, {
    secret,
    slug,
    name: opts.roll,
    stock: opts.stock,
    camera: opts.camera,
    location: opts.location,
    date: opts.date,
    published: opts.publish,
  });
  roll = { _id: id, published: opts.publish };
  console.log(`roll: created "${opts.roll}" (${opts.publish ? "published" : "draft, publish it at /admin/photos"})`);
} else console.log(`roll: adding to "${roll.name}"`);

const onRoll = (await client.query(api.rolls.get, { secret, id: roll._id })).photos;
const have = new Set(onRoll.map((p) => p.name));

const added = [];
files.sort();
if (opts.reverse) files.reverse();
for (const file of files) {
  const name = slugify(basename(file, extname(file)));
  if (have.has(name)) {
    console.log(`  ${name}: already on the roll`);
    continue;
  }
  // crop off a plain border (if any), then a few more pixels so no fringe of it is left
  const trimmed = await sharp(file).rotate().trim({ background: "#ffffff", threshold: 40 }).toBuffer({ resolveWithObject: true });
  const inset = Math.round(Math.min(trimmed.info.width, trimmed.info.height) * 0.004);
  const { data: jpeg, info } = await sharp(trimmed.data)
    .extract({ left: inset, top: inset, width: trimmed.info.width - 2 * inset, height: trimmed.info.height - 2 * inset })
    .resize(LONG_SIDE, LONG_SIDE, { fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 88, mozjpeg: true, chromaSubsampling: "4:4:4" })
    .toBuffer({ resolveWithObject: true });
  const { data } = await sharp(jpeg).resize(1, 1).raw().toBuffer({ resolveWithObject: true });
  const tone = "#" + [...data.subarray(0, 3)].map((c) => c.toString(16).padStart(2, "0")).join("");
  // added one at a time, so a re-run after an error carries on where it stopped
  const photo = { file: await upload(jpeg), name, width: info.width, height: info.height, tone };
  await client.mutation(api.photos.add, { secret, roll: roll._id, photos: [photo] });
  added.push(photo);
  console.log(`  ${name}: ${info.width}×${info.height}, ${(info.size / 1e6).toFixed(1)} MB`);
}

console.log(`photos: added ${added.length}, ${have.size} already there`);
console.log("The site picks this up within an hour. To see it now, save anything in /admin.");
