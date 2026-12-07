import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Gavel, Send } from 'lucide-react';
import { personLabel } from '../../lib/people';
import { useDemoStore } from '../../state/DemoStore';
import { useAuth } from '../../lib/auth';
import { canAct } from '../../lib/access';
import { Card } from '../../components/ui/Card';
import type { Inspection } from '../../types';

/** On a rejected report, the ULB officer can mark Action required (demo only). */
export function UlbDecision({ insp }: { insp: Inspection }) {
  const { t } = useTranslation();
  const { markActionRequired } = useDemoStore();
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const { user } = useAuth();

  if (!canAct(user?.role) || (insp.status !== 'not_cleaned' && !sentTo)) return null;

  return (
    <Card icon={Gavel} id="ulb-decision" title={t('inspection.ulb.title')}>
      {sentTo ? (
        <p role="status" className="rounded-lg bg-teal-wash px-3 py-2 text-sm font-semibold text-teal-ink">
          {t('inspection.ulb.sent', { iec: sentTo })}
        </p>
      ) : (
        <>
          <p className="text-sm">{t('inspection.ulb.prompt')}</p>
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              const a = await markActionRequired(insp.id);
              setBusy(false);
              if (a) setSentTo(personLabel(a.iecOfficerId, t));
            }}
            className="tap mt-3 inline-flex items-center gap-1.5 rounded-full bg-navy px-4 py-2 text-sm font-semibold text-white hover:bg-navy-soft disabled:opacity-60"
          >
            <Send aria-hidden="true" className="size-4" />
            {busy ? t('inspection.ulb.marking') : t('inspection.ulb.mark')}
          </button>
        </>
      )}
      <p className="mt-2 text-xs text-muted">{t('inspection.ulb.demo')}</p>
    </Card>
  );
}
