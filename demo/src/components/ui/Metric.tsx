import type { ReactNode } from 'react';
import { StatLink } from './StatLink';

interface MetricProps {
  label: string;
  value: string;
  /** Records link. Omit for numbers that are a rule, not records (e.g. a target). */
  to?: string;
  sub?: ReactNode;
  size?: 'xl' | 'lg' | 'md' | 'sm';
  className?: string;
}

const PLAIN = { xl: 'text-4xl sm:text-5xl font-extrabold tracking-tight', lg: 'text-3xl sm:text-4xl font-extrabold tracking-tight', md: 'text-xl font-bold', sm: 'text-base font-semibold' };

/** Label above a number; the number links to its records when `to` is given. */
export function Metric({ label, value, to, sub, size = 'lg', className = '' }: MetricProps) {
  return (
    <div className={`min-w-0 ${className}`}>
      <p className="text-sm text-ink">{label}</p>
      <div className="mt-1">
        {to ? (
          <StatLink to={to} value={value} label={label} size={size} />
        ) : (
          <span className={`text-navy tabular ${PLAIN[size]}`}>{value}</span>
        )}
      </div>
      {sub && <div className="mt-1 text-xs text-muted">{sub}</div>}
    </div>
  );
}
