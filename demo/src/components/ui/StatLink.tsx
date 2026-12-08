import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowUpRight } from 'lucide-react';
import { canOpen, sampleWardId } from '../../lib/access';
import { wards } from '../../data';
import { useAuth } from '../../lib/auth';

/** False when the signed-in role cannot open `to` (a viewer), so a number shows as plain text, not a dead-end link. */
export function useCanOpen(to: string): boolean {
  const { user } = useAuth();
  return !user || canOpen(user.role, to.split(/[?#]/)[0], sampleWardId(wards));
}

interface StatLinkProps {
  to: string;
  value: string;
  /** What the number counts, read out to screen readers with the value. */
  label: string;
  size?: 'xl' | 'lg' | 'md' | 'sm';
  className?: string;
}

const SIZES = {
  xl: 'text-4xl sm:text-5xl font-extrabold tracking-tight',
  lg: 'text-3xl sm:text-4xl font-extrabold tracking-tight',
  md: 'text-xl font-bold',
  sm: 'text-base font-semibold',
};

/** A number that opens the records behind it ("proof behind every number"). */
export function StatLink({ to, value, label, size = 'lg', className = '' }: StatLinkProps) {
  const { t } = useTranslation();
  const open = useCanOpen(to);
  if (!open) return <span className={`inline-flex text-navy tabular ${SIZES[size]} ${className}`}>{value}</span>;
  return (
    <Link
      to={to}
      aria-label={`${value} ${label}. ${t('common.openRecords')}`}
      title={t('common.openRecords')}
      className={`group inline-flex items-start gap-0.5 rounded-md text-navy tabular decoration-teal decoration-2 underline-offset-4 hover:underline active:translate-y-px ${SIZES[size]} ${className}`}
    >
      <span>{value}</span>
      <ArrowUpRight
        aria-hidden="true"
        className="size-4 shrink-0 text-muted transition duration-150 ease-soft group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-teal-ink"
      />
    </Link>
  );
}
