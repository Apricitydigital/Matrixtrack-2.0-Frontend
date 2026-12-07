import { useTranslation } from 'react-i18next';
import { AlertTriangle, CheckCircle2, CircleAlert } from 'lucide-react';
import type { Rag } from '../../types';

const STYLE: Record<Rag, string> = {
  green: 'bg-teal-wash text-teal-ink',
  amber: 'bg-amber-wash text-amber-ink',
  red: 'bg-rose-wash text-rose-ink',
};
const ICON = { green: CheckCircle2, amber: AlertTriangle, red: CircleAlert };

/** On track / Watch / Act today. Always icon + words, never colour alone. */
export function RagBadge({ rag, className = '' }: { rag: Rag; className?: string }) {
  const { t } = useTranslation();
  const Icon = ICON[rag];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${STYLE[rag]} ${className}`}
    >
      <Icon aria-hidden="true" className="size-3.5" />
      {t(`rag.${rag}`)}
    </span>
  );
}
