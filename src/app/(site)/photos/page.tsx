/**
 * /photos: every published roll of film, as a gallery of prints (components/photos/PhotoLibrary).
 * Rolls and photos are edited at /admin/photos; new rolls usually come in
 * with `pnpm photos` (scripts/import-photos.mjs).
 */
import type { Metadata } from "next";
import { getRolls } from "@/lib/content";
import { pad2 } from "@/lib/format";
import { SectionHead } from "@/components/layout/SectionHead";
import { PhotoLibrary } from "@/components/photos/PhotoLibrary";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Photos",
  description: "Photographs by Jack Mechem, shot on film.",
};

export default async function PhotosPage() {
  const rolls = await getRolls();
  const frames = rolls.reduce((n, r) => n + r.photos.length, 0);

  return (
    <section className="section photos-page">
      <SectionHead title="Photos" caption={["shot on film", `${pad2(rolls.length)} rolls · ${pad2(frames)} frames`]} />
      {rolls.length ? <PhotoLibrary rolls={rolls} /> : <p className="roll-empty cap">The first roll is still in the developer.</p>}
    </section>
  );
}
