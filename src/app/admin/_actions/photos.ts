"use server";

/** Roll and photo actions for /admin/photos and /admin/photos/<roll id>. */
import { redirect } from "next/navigation";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { isAdmin } from "@/lib/auth";
import { adminSecret, convex } from "@/lib/convex-admin";
import { TAGS } from "@/lib/content";
import { direction, field, optional, refreshSite, write, type FormState } from "./shared";

const rollId = (form: FormData, name = "roll") => field(form, name) as Id<"rolls">;
const photoId = (form: FormData) => field(form, "id") as Id<"photos">;
const rollPage = (id: string, query = "") => `/admin/photos/${id}${query}`;

/* ---- Rolls ---- */

/** Create a roll (then open it to add photos), or update it when the form has an id. */
export async function saveRoll(_: FormState, form: FormData): Promise<FormState> {
  const roll = {
    slug: field(form, "slug"),
    name: field(form, "name"),
    stock: field(form, "stock"),
    camera: optional(form, "camera"),
    location: optional(form, "location"),
    date: optional(form, "date"),
    notes: optional(form, "notes"),
    published: form.get("published") === "on",
  };
  let id: string = field(form, "id");
  const error = await write(async (secret) => {
    if (id) await convex().mutation(api.rolls.update, { secret, id: id as Id<"rolls">, ...roll });
    else id = await convex().mutation(api.rolls.create, { secret, ...roll });
  });
  if (error) return error;
  refreshSite(TAGS.photos);
  redirect(rollPage(id, "?saved=1"));
}

/** Delete a roll, its photos and their images. */
export async function deleteRoll(form: FormData) {
  if (!(await isAdmin())) redirect("/admin");
  await convex().mutation(api.rolls.remove, { secret: adminSecret(), id: rollId(form, "id") });
  refreshSite(TAGS.photos);
  redirect("/admin/photos");
}

export async function moveRoll(form: FormData) {
  await write((secret) => convex().mutation(api.rolls.move, { secret, id: rollId(form, "id"), dir: direction(form) }));
  refreshSite(TAGS.photos);
  redirect("/admin/photos");
}

/* ---- Photos ---- */

/** A one-off URL for the browser to upload a photo to Convex file storage (AddPhotos). */
export async function photoUploadUrl() {
  if (!(await isAdmin())) throw new Error("Not signed in");
  return await convex().mutation(api.photos.uploadUrl, { secret: adminSecret() });
}

type NewPhoto = { file: Id<"_storage">; name?: string; width: number; height: number; tone?: string };

/** Add uploaded photos to the end of a roll. `photos` is JSON from AddPhotos: [{ file, name, width, height, tone }]. */
export async function addPhotos(_: FormState, form: FormData): Promise<FormState> {
  const roll = rollId(form);
  let photos: NewPhoto[];
  try {
    photos = (JSON.parse(field(form, "photos") || "[]") as NewPhoto[]).map(({ file, name, width, height, tone }) => ({ file, name, width, height, tone }));
  } catch {
    return { error: "Something went wrong reading the photos. Try again." };
  }
  if (!photos.length) return { error: "Pick some photos first." };
  const error = await write((secret) => convex().mutation(api.photos.add, { secret, roll, photos }));
  if (error) return error;
  refreshSite(TAGS.photos);
  redirect(rollPage(roll, "?saved=1"));
}

/**
 * Save a photo's title, caption and the rest. "Save & next" sends `next`
 * (the following photo's id), which opens that one straight away.
 */
export async function savePhoto(_: FormState, form: FormData): Promise<FormState> {
  const id = photoId(form);
  const roll = rollId(form);
  const moved = roll !== field(form, "currentRoll");
  const next = moved ? "" : field(form, "next"); // moved to another roll: show it there instead
  const error = await write((secret) =>
    convex().mutation(api.photos.update, {
      secret,
      id,
      roll,
      title: optional(form, "title"),
      caption: optional(form, "caption"),
      alt: optional(form, "alt"),
      frame: optional(form, "frame"),
      featured: form.get("featured") === "on",
    }),
  );
  if (error) return error;
  refreshSite(TAGS.photos);
  redirect(rollPage(roll, next ? `?edit=${next}&saved=1` : `?saved=1#p-${id}`));
}

/** Delete a photo and its image. */
export async function deletePhoto(form: FormData) {
  if (!(await isAdmin())) redirect("/admin");
  await convex().mutation(api.photos.remove, { secret: adminSecret(), id: photoId(form) });
  refreshSite(TAGS.photos);
  redirect(rollPage(field(form, "roll")));
}

export async function movePhoto(form: FormData) {
  await write((secret) => convex().mutation(api.photos.move, { secret, id: photoId(form), dir: direction(form) }));
  refreshSite(TAGS.photos);
  redirect(rollPage(field(form, "roll"), `#p-${field(form, "id")}`));
}
