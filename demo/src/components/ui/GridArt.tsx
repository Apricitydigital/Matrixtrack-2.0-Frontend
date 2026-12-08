/**
 * Decorative drawn ward grid for the dark hero bands: mostly on-track teal wards, a few amber, one red,
 * echoing the city map. Purely visual, so it is hidden from screen readers.
 */
const ROWS = ['ggtggaggt', 'gtggggtgg', 'ggagtggrg', 'tgggggtag', 'ggtgaggtg', 'gggtggggt'];
const FILL: Record<string, string> = { g: '#6aab9c', t: '#8fd1c0', a: '#eda100', r: '#d03b3b' };

export function GridArt({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 228 152" className={className}>
      {ROWS.flatMap((row, y) =>
        [...row].map((c, x) => (
          <rect
            key={`${x}-${y}`}
            x={x * 25 + (x > 3 ? 3 : 0)}
            y={y * 25 + (y > 2 ? 3 : 0)}
            width="21"
            height="21"
            rx="5"
            fill={FILL[c]}
            fillOpacity={c === 'g' ? 0.35 : c === 't' ? 0.55 : 0.9}
          />
        )),
      )}
      {/* A map pin over the one ward that needs action today. */}
      <g transform="translate(188 52)">
        <path d="M0 -22c-7 0 -12 5 -12 12c0 9 12 20 12 20s12 -11 12 -20c0 -7 -5 -12 -12 -12z" fill="#fff" />
        <circle cy="-10" r="4.5" fill="#d03b3b" />
      </g>
    </svg>
  );
}
