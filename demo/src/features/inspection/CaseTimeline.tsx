import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, BadgeCheck, Camera, CheckCircle2, CircleAlert, Clock, History, Send, Sparkles, Upload, type LucideIcon } from 'lucide-react';
import { city } from '../../data';
import { fmtDateTime } from '../../lib/format';
import { personLabel } from '../../lib/people';
import { correctivePhoto, photoFor } from '../../lib/photos';
import { Card } from '../../components/ui/Card';
import type { Action, Asset, DemoTime, Inspection } from '../../types';

type Tone = 'done' | 'good' | 'bad' | 'waiting';

interface Step {
  key: string;
  icon: LucideIcon;
  tone: Tone;
  title: string;
  at?: DemoTime;
  by?: string;
  body?: ReactNode;
}

const TONE: Record<Tone, string> = {
  done: 'bg-hero text-navy border-line',
  good: 'bg-teal-wash text-teal-ink border-good/40',
  bad: 'bg-rose-wash text-rose-ink border-act/40',
  waiting: 'bg-white text-amber-ink border-watch border-dashed',
};

/** Daroga → AI → SI → ULB officer → IEC officer → corrective photo → Action taken. */
export function CaseTimeline({ insp, asset, action }: { insp: Inspection; asset: Asset; action: Action | null }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const steps: Step[] = [];

  steps.push({ key: 'sub', icon: Camera, tone: 'done', title: t('inspection.timeline.submitted'), at: insp.at, by: personLabel(insp.darogaId, t) });
  steps.push(
    insp.ai.verdict === 'awaiting'
      ? { key: 'ai', icon: Sparkles, tone: 'waiting', title: t('inspection.timeline.aiAwaiting') }
      : { key: 'ai', icon: Sparkles, tone: 'done', title: t('inspection.timeline.ai', { v: t(`ai.${insp.ai.verdict}`) }) },
  );

  if (insp.si) {
    steps.push({
      key: 'si',
      icon: insp.si.result === 'cleaned' ? CheckCircle2 : CircleAlert,
      tone: insp.si.result === 'cleaned' ? 'good' : 'bad',
      title: t('inspection.timeline.si', { v: t(`status.${insp.si.result}`) }),
      at: insp.si.at,
      by: personLabel(insp.si.siId, t),
    });
  } else {
    steps.push({ key: 'si-wait', icon: Clock, tone: 'waiting', title: t('inspection.timeline.awaitingSi') });
  }

  if (insp.status === 'not_cleaned') {
    steps.push({ key: 'ulb-wait', icon: Clock, tone: 'waiting', title: t('inspection.timeline.awaitingUlb') });
  }

  if (action) {
    for (const e of action.events) {
      if (e.type === 'raised') {
        steps.push({
          key: 'raised',
          icon: Send,
          tone: 'bad',
          title: t('inspection.timeline.raised'),
          at: e.at,
          by: personLabel(e.byId, t),
          body: t('inspection.timeline.raisedBody', { iec: personLabel(action.iecOfficerId, t) }),
        });
      } else if (e.type === 'evidence_uploaded') {
        steps.push({
          key: 'evidence',
          icon: Upload,
          tone: 'done',
          title: t('inspection.timeline.evidence'),
          at: e.at,
          by: personLabel(e.byId, t),
          body: (
            <div className="mt-2 grid max-w-md grid-cols-2 gap-3">
              <figure className="min-w-0 rounded-xl border border-line bg-card p-1.5 shadow-sm">
                <img src={photoFor(insp.module, insp.status, insp.ai.verdict)} alt="" className="aspect-[4/3] w-full rounded-lg object-cover" />
                <figcaption className="mt-1.5 px-1 text-xs text-muted">{t('inspection.timeline.before')}</figcaption>
              </figure>
              <figure className="min-w-0 rounded-xl border-2 border-good/50 bg-card p-1.5 shadow-sm">
                <img src={correctivePhoto(insp.module)} alt={t('inspection.timeline.correctiveAlt', { asset: asset.code })} className="aspect-[4/3] w-full rounded-lg object-cover" />
                <figcaption className="mt-1.5 px-1 text-xs font-semibold text-teal-ink">{t('inspection.timeline.after')}</figcaption>
              </figure>
            </div>
          ),
        });
      } else if (e.type === 'verified') {
        steps.push({ key: 'verified', icon: BadgeCheck, tone: 'good', title: t('inspection.timeline.verified'), at: e.at, by: personLabel(e.byId, t) });
      } else if (e.type === 'escalated') {
        steps.push({
          key: 'escalated',
          icon: AlertTriangle,
          tone: 'bad',
          title: t('inspection.timeline.escalated', { days: city.rules.escalateAfterDays }),
          at: e.at,
        });
      }
    }
    if (action.stage === 'action_required' || action.stage === 'escalated') {
      steps.push({ key: 'iec-wait', icon: Clock, tone: 'waiting', title: t('inspection.timeline.awaitingIec') });
    } else if (action.stage === 'evidence_submitted') {
      steps.push({ key: 'verify-wait', icon: Clock, tone: 'waiting', title: t('inspection.timeline.awaitingVerify') });
    }
  }

  return (
    <Card icon={History} id="timeline" title={t('inspection.timeline.title')}>
      <ol className="relative">
        {steps.map((s, idx) => {
          const Icon = s.icon;
          const last = idx === steps.length - 1;
          return (
            <li key={s.key} className="relative flex gap-4 pb-6 last:pb-0">
              {!last && <span aria-hidden="true" className="absolute top-11 bottom-1 left-[18px] w-1 rounded-full bg-gradient-to-b from-teal/70 to-line" />}
              <span className={`relative grid size-10 shrink-0 place-items-center rounded-full border-2 shadow-sm ring-4 ring-card ${TONE[s.tone]}`}>
                <Icon aria-hidden="true" className="size-5" />
              </span>
              <div className="min-w-0 flex-1 rounded-xl border border-line bg-page/60 px-4 py-3">
                <p className={`font-semibold ${s.tone === 'waiting' ? 'text-amber-ink' : 'text-navy'}`}>{s.title}</p>
                {(s.at || s.by) && (
                  <p className="text-xs text-muted">
                    {s.by}
                    {s.by && s.at && ' · '}
                    {s.at && fmtDateTime(s.at, lang)}
                  </p>
                )}
                {s.body && <div className="mt-1 text-sm">{s.body}</div>}
              </div>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
