import type { ReactNode } from 'react';
import { Metric } from './Metric';

// Left edge colours used on the real dashboard tiles.
const EDGE = {
  none: 'border-l-line',
  good: 'border-l-good',
  act: 'border-l-act',
  watch: 'border-l-watch',
  fixed: 'border-l-fixed',
  teal: 'border-l-teal',
  rose: 'border-l-rose',
} as const;

/** Real dashboard tile: white, thin border, coloured left edge, label above a big number. */
export function EdgeTile({ label, value, to, sub, edge = 'none' }: { label: string; value: string; to?: string; sub?: ReactNode; edge?: keyof typeof EDGE }) {
  return (
    <div className={`min-w-0 rounded-xl border border-l-[3px] border-line bg-card p-4 sm:p-5 ${EDGE[edge]}`}>
      <Metric label={label} value={value} to={to} sub={sub} />
    </div>
  );
}
