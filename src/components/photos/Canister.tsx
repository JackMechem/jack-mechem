/**
 * A 35mm film canister standing upright, drawn in its stock's colours (see
 * lib/filmStocks.ts): black caps, a band with the brand, the stock's name
 * running down the side and its speed, the dark felt lip the film comes out
 * of, and a strip of masking tape with the roll's name written on it.
 * Used by CanisterShelf. Styles: styles/photos.css (.can-…)
 */
import { stockFor } from "@/lib/filmStocks";

export function Canister({ stock, label }: { stock: string; label: string }) {
  const s = stockFor(stock);
  const line = s.line.toUpperCase();
  return (
    <svg className="can-body" viewBox="0 0 100 160" aria-hidden="true">
      <defs>
        <linearGradient id="can-cap" x1="0" x2="1">
          <stop offset="0" stopColor="#0b0a09" />
          <stop offset=".3" stopColor="#4a4642" />
          <stop offset=".62" stopColor="#1d1b19" />
          <stop offset="1" stopColor="#050505" />
        </linearGradient>
        {/* light from the left, falling off round the cylinder */}
        <linearGradient id="can-shade" x1="0" x2="1">
          <stop offset="0" stopColor="#000" stopOpacity=".38" />
          <stop offset=".2" stopColor="#fff" stopOpacity=".28" />
          <stop offset=".42" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".45" />
        </linearGradient>
      </defs>

      {/* spool knob and top cap (black, with a sheen) */}
      <rect x="40" y="0" width="20" height="12" rx="1.5" fill="url(#can-cap)" />
      <path d="M44 2v8M48 2v8M52 2v8M56 2v8" stroke="#0009" strokeWidth=".8" />
      <rect x="6" y="10" width="88" height="12" rx="3" fill="url(#can-cap)" />

      {/* body: colour, band, stripe, words */}
      <rect x="10" y="21" width="80" height="128" fill={s.body} />
      <rect x="10" y="21" width="80" height="24" fill={s.band} />
      {s.stripe && <rect x="10" y="128" width="80" height="6" fill={s.stripe} />}
      <text x="47" y="37.5" textAnchor="middle" fill={s.bandInk} className="can-brand">
        {s.brand.toUpperCase()}
      </text>
      <g transform="translate(47 96) rotate(-90)">
        {/* a long name (e.g. EKTACOLOR PRO) is set smaller to fit down the side */}
        <text textAnchor="middle" dominantBaseline="central" fill={s.ink} className="can-line" style={line.length > 6 ? { fontSize: Math.max(13, (26 * 6) / line.length) } : undefined} textLength={Math.min(line.length > 6 ? 50 : 52, line.length * 11)} lengthAdjust="spacingAndGlyphs">
          {line}
        </text>
      </g>
      {s.speed && (
        <text x="47" y="146" textAnchor="middle" fill={s.ink} className="can-speed">
          {s.speed}
        </text>
      )}

      {/* the roll's name on a strip of masking tape */}
      <g transform="rotate(-5 47 58)">
        <rect x="13" y="50" width="70" height="17" fill="#efe5cc" />
        <path d="M13 50l-1.5 3 1.5 3-1.5 3 1.5 3-1.5 3 1.5 2M83 50l1.5 3-1.5 3 1.5 3-1.5 3 1.5 3-1.5 2" stroke="#efe5cc" strokeWidth="1.2" fill="none" />
        <text x="48" y="62" textAnchor="middle" fill="#2a2118" className="can-tape" textLength={Math.min(62, label.length * 5.6)} lengthAdjust="spacingAndGlyphs">
          {label.toUpperCase()}
        </text>
      </g>

      <rect x="10" y="21" width="80" height="128" fill="url(#can-shade)" />

      {/* felt lip on the right, where the film comes out */}
      <rect x="85" y="26" width="9" height="118" rx="2" fill="#1c1713" />
      <rect x="86.5" y="28" width="2" height="114" fill="#3a2f26" />

      {/* bottom cap: flat, the spool only sticks out of the top */}
      <rect x="6" y="148" width="88" height="12" rx="3" fill="url(#can-cap)" />
    </svg>
  );
}
