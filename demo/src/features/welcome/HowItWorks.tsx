import { useTranslation } from 'react-i18next';
import { Camera, CheckCircle2, ScanFace, XCircle } from 'lucide-react';

const STEPS = ['daroga', 'ai', 'si', 'action', 'city'] as const;

export function HowItWorks() {
  const { t } = useTranslation();
  return (
    <section aria-labelledby="how-it-works" className="rounded-card border border-line bg-card p-5 sm:p-6">
      <h2 id="how-it-works" className="mb-4 text-eyebrow">
        {t('welcome.howItWorks')}
      </h2>
      <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {STEPS.map((key, i) => (
          <li key={key} className="flex gap-3 lg:flex-col">
            <span
              aria-hidden="true"
              className="grid size-8 shrink-0 place-items-center rounded-full bg-teal-wash text-sm font-bold text-teal-ink"
            >
              {i + 1}
            </span>
            <span>
              <span className="block font-semibold text-navy">{t(`welcome.steps.${key}.title`)}</span>
              <span className="mt-1 block text-sm">{t(`welcome.steps.${key}.body`)}</span>
            </span>
          </li>
        ))}
      </ol>
      <div className="mt-5 border-t border-line pt-4">
        <p className="font-semibold text-navy">{t('welcome.photoCheck.title')}</p>
        <p className="mt-1 text-sm">{t('welcome.photoCheck.body')}</p>
        <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-teal-wash px-3 py-1 text-sm font-semibold text-teal-ink">
          <Camera aria-hidden="true" className="size-4" />
          {t('welcome.photoCheck.task')}
        </p>
        <div className="mt-3 grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 sm:max-w-xl">
          <figure className="overflow-hidden rounded-lg border border-teal-ink/30 bg-card">
            <img src={`${import.meta.env.BASE_URL}demo-photos/litter_bins-clean.jpg`} alt="" className="aspect-[4/3] w-full object-cover" />
            <figcaption className="flex items-start gap-2 bg-teal-wash px-3 py-2 text-sm">
              <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-teal-ink" />
              <span>
                <span className="block font-semibold text-teal-ink">{t('welcome.photoCheck.accepted')}</span>
                <span>{t('welcome.photoCheck.acceptedNote')}</span>
              </span>
            </figcaption>
          </figure>
          <figure className="overflow-hidden rounded-lg border border-rose-ink/30 bg-card">
            <img src={`${import.meta.env.BASE_URL}demo-photos/toilet-clean.jpg`} alt="" className="aspect-[4/3] w-full object-cover" />
            <figcaption className="flex items-start gap-2 bg-rose-wash px-3 py-2 text-sm">
              <XCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-rose-ink" />
              <span>
                <span className="block font-semibold text-rose-ink">{t('welcome.photoCheck.rejected')}</span>
                <span>{t('welcome.photoCheck.rejectedNote')}</span>
              </span>
            </figcaption>
          </figure>
        </div>
      </div>
      <p className="mt-5 flex items-start gap-2 border-t border-line pt-4 text-sm">
        <ScanFace aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-teal-ink" />
        {t('welcome.attendanceNote')}
      </p>
    </section>
  );
}
