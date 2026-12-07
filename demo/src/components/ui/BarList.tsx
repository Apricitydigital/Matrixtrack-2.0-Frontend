import { Link } from 'react-router-dom';
import { RAG_FILL } from '../../lib/rag';
import { RagBadge } from './RagBadge';
import type { Rag } from '../../types';

export interface BarItem {
  key: string;
  label: string;
  /** 0..100 */
  value: number;
  /** Formatted value shown at the bar end. */
  display: string;
  sub?: string;
  rag: Rag | null;
  to: string;
}

/**
 * Ranked horizontal bars for a rate (0–100%). Each row is one link with its value
 * written out and a status badge, so the colour never carries meaning alone.
 */
export function BarList({ items, wide = false }: { items: BarItem[]; wide?: boolean }) {
  return (
    <ul className={wide ? "grid gap-1 sm:grid-cols-2 sm:gap-x-8 lg:grid-cols-3" : "space-y-1"}>
      {items.map((it) => (
        <li key={it.key}>
          <Link to={it.to} className="block rounded-lg px-2 py-1.5 hover:bg-hero">
            <span className="flex items-baseline justify-between gap-2">
              <span className="min-w-0 truncate text-sm font-medium text-navy">{it.label}</span>
              <span className="flex shrink-0 items-center gap-2">
                <span className="text-sm font-semibold text-navy tabular">{it.display}</span>
                {it.rag && <RagBadge rag={it.rag} className="hidden min-[420px]:inline-flex" />}
              </span>
            </span>
            <span className="mt-1 block h-2 w-full overflow-hidden rounded bg-track" aria-hidden="true">
              <span
                className={`bar-x block h-full rounded ${it.rag ? RAG_FILL[it.rag] : 'bg-quiet'}`}
                style={{ width: `${Math.max(0, Math.min(100, it.value))}%` }}
              />
            </span>
            {it.sub && <span className="mt-0.5 block text-xs text-muted tabular">{it.sub}</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
