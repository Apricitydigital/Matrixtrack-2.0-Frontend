import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Target } from 'lucide-react';
import { city } from '../../data';
import { fmtDay, fmtInt, fmtPct } from '../../lib/format';
import { stillNeeded, totalsFor } from '../../lib/metrics';
import { recordsLink, SUBMITTED } from '../../lib/records';
import { DEFAULT_TARGET_PCT } from '../../state/mutations';
import { useDemoStore } from '../../state/DemoStore';
import { Metric } from '../../components/ui/Metric';

const OPTIONS = [10, 15, 20, 25, 30];

/** Real "Inspection target for selected dates", with a demo-only "Update target" control. */
export function TargetPanel() {
  const { t, i18n } = useTranslation();
  const { targetPct, setTargetPct } = useDemoStore();
  const [editing, setEditing] = useState(false);
  const [choice, setChoice] = useState(targetPct);
  const [saved, setSaved] = useState<number | null>(null);
  const selectId = useId();
  const tot = totalsFor();
  const days = city.windowDays;
  const needed = stillNeeded(tot);
  const figures = [
    { key: 'required', value: fmtInt(tot.assets * days), sub: t('ulb.target.at100') },
    { key: 'target', value: fmtInt(tot.target) },
    { key: 'submitted', value: fmtInt(tot.received), to: recordsLink({ status: SUBMITTED }) },
    { key: 'needed', value: fmtInt(needed) },
  ];

  return (
    <section id="target" aria-labelledby="target-title" className="rounded-card border border-line bg-card p-5 shadow-card sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="target-title" className="flex items-center gap-2 text-lg font-bold">
            <Target aria-hidden="true" className="size-5 text-steel" />
            {t('ulb.target.title')}
          </h2>
          <p className="mt-0.5 text-sm text-ink">{t('ulb.target.dates', { from: fmtDay(days, i18n.language), to: fmtDay(1, i18n.language) })}</p>
        </div>
        {!editing && (
          <button
            type="button"
            onClick={() => {
              setChoice(targetPct);
              setEditing(true);
              setSaved(null);
            }}
            className="rounded-xl border border-teal-ink px-4 py-2 text-sm font-semibold text-teal-ink hover:bg-teal-wash"
          >
            {t('ulb.target.update')}
          </button>
        )}
      </div>

      {editing && (
        <form
          className="mt-4 rounded-xl border border-line bg-hero p-4"
          onSubmit={(e) => {
            e.preventDefault();
            setTargetPct(choice);
            setSaved(choice);
            setEditing(false);
          }}
        >
          <label htmlFor={selectId} className="block text-sm font-semibold text-navy">
            {t('ulb.target.label')}
          </label>
          <select id={selectId} value={choice} onChange={(e) => setChoice(Number(e.target.value))} className="mt-2 min-h-11 w-full max-w-xs rounded-lg border border-line bg-card px-3 py-2 text-sm sm:min-h-0 text-navy">
            {OPTIONS.map((p) => (
              <option key={p} value={p}>
                {p === DEFAULT_TARGET_PCT ? t('ulb.target.optionDefault', { pct: p }) : t('ulb.target.option', { pct: p })}
              </option>
            ))}
          </select>
          <p className="mt-2 text-xs text-muted">{t('ulb.target.demoNote', { pct: DEFAULT_TARGET_PCT })}</p>
          <div className="mt-3 flex gap-2">
            <button type="submit" className="tap rounded-full bg-navy px-4 py-2 text-sm font-semibold text-white hover:bg-navy-soft">
              {t('ulb.target.save')}
            </button>
            <button type="button" onClick={() => setEditing(false)} className="tap rounded-full border border-line bg-card px-4 py-2 text-sm font-semibold text-navy hover:bg-white">
              {t('ulb.target.cancel')}
            </button>
          </div>
        </form>
      )}
      <p role="status" className={saved === null ? 'sr-only' : 'mt-4 rounded-lg bg-teal-wash px-3 py-2 text-sm font-semibold text-teal-ink'}>
        {saved !== null && t('ulb.target.saved', { pct: saved })}
      </p>

      <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-5 lg:grid-cols-4">
        {figures.map((f) => (
          <div key={f.key} className="border-line lg:border-l lg:pl-5 lg:first:border-l-0 lg:first:pl-0">
            <Metric label={t(`ulb.target.${f.key}`)} value={f.value} to={f.to} sub={f.sub} />
          </div>
        ))}
      </div>
      <p className="mt-5 text-sm text-ink tabular">
        {t('ulb.target.formula', { target: fmtInt(tot.target), received: fmtInt(tot.received), needed: fmtInt(needed), pct: fmtPct(tot.received, tot.target) })}
      </p>
      <p className="mt-3 border-t border-line pt-3 text-sm text-ink">{t('ulb.target.note')}</p>
    </section>
  );
}
