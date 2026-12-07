import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, CalendarCheck, CheckCircle2, PlayCircle } from 'lucide-react';
import { ViewChoices } from '../features/welcome/ViewChoices';
import { HowItWorks } from '../features/welcome/HowItWorks';
import { DemoVideo } from '../features/welcome/DemoVideo';
import { useTour } from '../features/tour/Tour';
import { GridArt } from '../components/ui/GridArt';

export default function WelcomePage() {
  const { t } = useTranslation();
  const { start } = useTour();
  return (
    <div className="stagger mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
      <section className="band relative overflow-hidden rounded-card p-6 shadow-card sm:p-12">
        <GridArt className="pointer-events-none absolute -right-10 -bottom-10 w-64 opacity-40 sm:w-80 xl:top-1/2 xl:right-10 xl:bottom-auto xl:w-[26rem] xl:-translate-y-1/2 xl:opacity-90" />
        <div className="relative xl:max-w-[62%]">
          <p className="text-eyebrow text-[#9fd8c9]">{t('welcome.eyebrow')}</p>
          <h1 className="mt-3 text-4xl leading-[1.05] font-extrabold tracking-tight text-white sm:text-6xl lg:text-7xl">
            {t('welcome.title')}
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/85 sm:text-xl">{t('welcome.purpose')}</p>
          <ul className="mt-8 grid gap-2.5 sm:grid-cols-3 sm:gap-3">
            {(['city', 'proof', 'fix'] as const).map((k) => (
              <li key={k} className="flex items-start gap-2 rounded-xl border border-white/15 bg-white/10 px-3.5 py-3 text-sm font-semibold text-white sm:text-base">
                <CheckCircle2 aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-[#9fd8c9]" />
                {t(`welcome.promise.${k}`)}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <DemoVideo />

      <div className="text-center">
        <button
          type="button"
          onClick={start}
          className="inline-flex w-full items-center justify-center gap-3 rounded-full bg-navy px-8 py-4 text-lg font-bold text-white shadow-[0_10px_30px_-8px_rgb(31_58_77/0.55)] ring-4 ring-teal/25 hover:-translate-y-0.5 hover:bg-navy-soft hover:shadow-[0_16px_36px_-8px_rgb(31_58_77/0.6)] sm:w-auto sm:text-xl"
        >
          <PlayCircle aria-hidden="true" className="size-6 shrink-0" />
          {t('welcome.tour.cta')}
        </button>
        <p className="mt-2 text-sm">{t('welcome.tourHint')}</p>
      </div>

      <HowItWorks />

      {/* Next steps: the two views and the booking link sit together in one panel. */}
      <div className="space-y-4 rounded-card border border-line bg-card p-4 shadow-card sm:p-6">
        <ViewChoices />
        <Link
          to="/book"
          className="card-link flex items-center gap-3 rounded-xl border border-teal/50 bg-teal-wash px-4 py-3.5 text-sm font-semibold text-teal-ink hover:border-teal-ink sm:text-base"
        >
          <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-lg bg-card ring-1 ring-teal/40">
            <CalendarCheck className="size-5" />
          </span>
          <span className="min-w-0 flex-1">{t('welcome.book')}</span>
          <ArrowRight aria-hidden="true" className="size-5 shrink-0" />
        </Link>
      </div>
    </div>
  );
}
