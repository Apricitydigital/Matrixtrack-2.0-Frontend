import { Link } from 'react-router-dom';

export interface Segment {
  key: string;
  value: number;
  /** Tailwind background class for the fill. */
  fill: string;
  label: string;
  to: string;
}

/**
 * Horizontal stacked bar. Segments are separated by a 2px surface gap and each one
 * links to its records. The legend beside it carries labels and counts, so colour is never alone.
 */
export function StackedBar({ segments, label, height = 'h-4' }: { segments: Segment[]; label: string; height?: string }) {
  const total = segments.reduce((a, s) => a + s.value, 0);
  const visible = segments.filter((s) => s.value > 0);
  return (
    <div role="img" aria-label={label} className={`bar-x flex w-full gap-0.5 ${height}`}>
      {visible.map((s, i) => (
        <Link
          key={s.key}
          to={s.to}
          tabIndex={-1}
          aria-hidden="true"
          title={`${s.label}: ${s.value}`}
          className={`${s.fill} min-w-1 transition-opacity hover:opacity-80 ${i === 0 ? 'rounded-l' : ''} ${
            i === visible.length - 1 ? 'rounded-r' : ''
          }`}
          style={{ flexGrow: s.value / Math.max(1, total), flexBasis: 0 }}
        />
      ))}
    </div>
  );
}

/** Single progress bar on a light track. */
export function ProgressBar({
  value,
  fill,
  label,
  height = 'h-2',
}: {
  value: number;
  fill: string;
  label: string;
  height?: string;
}) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(v)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`w-full overflow-hidden rounded bg-track ${height}`}
    >
      <div className={`bar-x ${fill} h-full rounded`} style={{ width: `${v}%` }} />
    </div>
  );
}
