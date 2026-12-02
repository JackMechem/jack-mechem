/**
 * The film stocks a roll can be shot on: the choices in the roll editor
 * (/admin/photos) and the colours of each stock's canister on the site
 * (components/photos/Canister.tsx). Add a stock here to make it pickable.
 * A roll whose stock isn't listed still works: it gets a plain grey canister.
 */
export type FilmStock = {
  /** as saved on the roll and printed along the film's edge */
  name: string;
  brand: string;
  /** the big word on the canister */
  line: string;
  speed: string;
  /** canister colours: the body, the band at the top (with the brand on it), a stripe at the bottom */
  body: string;
  band: string;
  bandInk: string;
  stripe?: string;
  ink: string;
};

export const FILM_STOCKS: FilmStock[] = [
  { name: "Kodak Gold 200", brand: "Kodak", line: "Gold", speed: "200", body: "#f4b41a", band: "#d1271f", bandInk: "#f9d24a", stripe: "#d1271f", ink: "#1b1306" },
  { name: "Kodak Portra 400", brand: "Kodak", line: "Portra", speed: "400", body: "#f1ece2", band: "#16150f", bandInk: "#f1ece2", stripe: "#ef8a1d", ink: "#16150f" },
  // Portra 400 under Eastman's professional name, so it gets Portra's colours
  { name: "Eastman Ektacolor Pro 400", brand: "Eastman", line: "Ektacolor Pro", speed: "400", body: "#f1ece2", band: "#16150f", bandInk: "#f1ece2", stripe: "#ef8a1d", ink: "#16150f" },
];

/** The stock with this name, or a plain one made up from the name. */
export function stockFor(name: string): FilmStock {
  const known = FILM_STOCKS.find((s) => s.name.toLowerCase() === name.trim().toLowerCase());
  if (known) return known;
  const words = name.trim().split(/\s+/);
  const speed = /^\d+$/.test(words.at(-1) ?? "") ? words.pop()! : "";
  const brand = words.length > 1 ? words.shift()! : "";
  return { name, brand, line: words.join(" ") || name, speed, body: "#9a968e", band: "#2b2925", bandInk: "#e8e3d8", ink: "#1a1917" };
}
