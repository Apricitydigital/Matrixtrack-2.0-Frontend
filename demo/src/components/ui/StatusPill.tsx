import { useTranslation } from 'react-i18next';
import { CheckCircle2, CircleAlert, Clock, Wrench } from 'lucide-react';
import { STATUS_GROUP, type StatusGroup } from '../../lib/rag';
import type { ReportStatus } from '../../types';

const STYLE: Record<StatusGroup, string> = {
  good: 'border-good/50 bg-teal-wash text-teal-ink',
  fixed: 'border-fixed/40 bg-[#eaf1fa] text-[#2a5a99]',
  watch: 'border-watch/60 bg-amber-wash text-amber-ink',
  act: 'border-act/40 bg-rose-wash text-rose-ink',
};
const ICON = { good: CheckCircle2, fixed: Wrench, watch: Clock, act: CircleAlert };

/** Official report status with icon + label. */
export function StatusPill({ status }: { status: ReportStatus }) {
  const { t } = useTranslation();
  const group = STATUS_GROUP[status];
  const Icon = ICON[group];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${STYLE[group]}`}
    >
      <Icon aria-hidden="true" className="size-3.5" />
      {t(`status.${status}`)}
    </span>
  );
}
