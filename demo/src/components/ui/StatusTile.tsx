import { StatLink } from './StatLink';
import type { StatusGroup } from '../../lib/rag';

// Real module-card tiles: tinted wash, label and count in the status ink.
const WASH: Record<StatusGroup, string> = {
  good: 'border-good/30 bg-teal-wash',
  fixed: 'border-watch/40 bg-amber-wash',
  watch: 'border-watch/40 bg-amber-wash',
  act: 'border-act/30 bg-rose-wash',
};
const INK: Record<StatusGroup, string> = {
  good: '!text-green-ink',
  fixed: '!text-amber-ink',
  watch: '!text-amber-ink',
  act: '!text-rose-ink',
};

const LABEL: Record<StatusGroup, string> = {
  good: 'text-green-ink',
  fixed: 'text-amber-ink',
  watch: 'text-amber-ink',
  act: 'text-rose-ink',
};

/** Tinted tile: status label above a count that opens the records behind it. */
export function StatusTile({ group, label, value, to, sub }: { group: StatusGroup; label: string; value: string; to: string; sub?: string }) {
  return (
    <div className={`flex min-h-[4.5rem] min-w-0 flex-col justify-between rounded-lg border p-2 ${WASH[group]}`}>
      <p className={`text-xs leading-tight font-medium break-words ${LABEL[group]}`}>{label}</p>
      <div>
        <StatLink to={to} value={value} label={label} size="md" className={`!font-medium ${INK[group]}`} />
        {sub && <p className="text-xs text-muted tabular">{sub}</p>}
      </div>
    </div>
  );
}
