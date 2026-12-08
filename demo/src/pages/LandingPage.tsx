import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, CalendarDays, Check, ChevronDown, Factory, Images, LayoutDashboard, LogIn, Play, PlayCircle, ScanFace, type LucideIcon } from 'lucide-react';
import { LANDMARKS, type Landmark } from '../data/landmarks';
import { MODULE_ICON } from '../lib/modules';
import { MODULE_IDS } from '../types';
import { LandingBar } from '../features/landing/LandingBar';
import { LoginGate, useLoginGate } from '../features/landing/LoginGate';
import { LangToggle } from '../components/layout/LangToggle';
import { DemoBadge } from '../components/layout/DemoBadge';
import { useAuth } from '../lib/auth';
import { demoHref, LOGIN_URL } from '../config';
import '../features/landing/landing.css';

// Own chunk: the story carries framer-motion and the scenes, so the first paint loads neither.
const DayStory = lazy(() => import('../features/landing/DayStory'));
const FILM = `${import.meta.env.BASE_URL}landing/film/day-film`;
const ASKS = ['score', 'proof', 'fix'] as const;
const PROMISES = ['city', 'proof', 'fix'] as const;
// Hero preview of Bin 14's day: the times come from the story, the statuses from the product.
const BIN_DAY: [string, string, string][] = [
  ['photo', 'landing.how.flow.daroga.title', 'bg-(--sand) text-(--ink)'],
  ['si', 'status.not_cleaned', 'bg-[#fbe4d9] text-(--terra-ink)'],
  ['fix', 'status.action_required', 'bg-(--terra) text-white'],
  ['night', 'status.action_taken', 'bg-[#e5eee6] text-(--neem)'],
];
// Each role, the description it is known by in the product, and when in the day it acts.
const ROLES: [string, string, string][] = [
  ['commissioner', 'welcome.commissioner.desc', 'night'],
  ['ulb', 'welcome.ulb.desc', 'fix'],
  ['si', 'welcome.steps.si.body', 'si'],
  ['daroga', 'welcome.steps.daroga.body', 'photo'],
  ['iec', 'welcome.steps.action.body', 'fix'],
];
// Demo Nagar Nigam (api-data/demo/city.json and assets.json).
const LEVELS: [string, string][] = [
  ['city', '1'],
  ['zones', '6'],
  ['wards', '40'],
  ['beats', '182'],
  ['assets', '1,515'],
];
const PEOPLE: [string, LucideIcon][] = [
  ['attendance', ScanFace],
  ['plant', Factory],
];
const GATED: [string, LucideIcon][] = [
  ['proof', Images],
  ['dashboard', LayoutDashboard],
  ['tour', PlayCircle],
];
const FAQ = ['photos', 'ai', 'notClean', 'services', 'hindi', 'demo'] as const;
const ALL_PHOTOS: Landmark[] = Object.values(LANDMARKS);
// Mosaic: Indore leads at 2x2 and a few tiles run wide, so the cells fill exactly (2 x 7 on phones, 5 x 3 on desktop).
const MOSAIC_PHOTOS = [LANDMARKS.rajwada, ...ALL_PHOTOS.filter((p) => p !== LANDMARKS.rajwada)];
const MOSAIC: Record<string, string> = {
  rajwada: 'col-span-2 row-span-2',
  taj: 'lg:col-span-2',
  gateway: 'lg:col-span-2',
  goldenTemple: 'col-span-2 lg:col-span-1',
};

function Head({ id, title, body, children }: { id: string; title: string; body?: string; children?: ReactNode }) {
  return (
    <div className="max-w-3xl">
      <h2 id={`${id}-title`} className="display text-[2.5rem] leading-[1.1] sm:text-[3.25rem]">
        {title}
      </h2>
      {body && <p className="measure mt-5">{body}</p>}
      {children}
    </div>
  );
}

function Gated({ to, onGate, children }: { to: string | null; onGate: (e: { currentTarget: HTMLElement }) => void; children: ReactNode }) {
  const cls = 'group flex h-full w-full flex-col items-start rounded-2xl border-2 border-(--rule) bg-(--paper) p-6 text-left transition hover:border-(--terra)';
  return to ? (
    <a href={to} className={cls}>
      {children}
    </a>
  ) : (
    <button type="button" onClick={onGate} className={cls}>
      {children}
    </button>
  );
}

export default function LandingPage() {
  const { t, i18n } = useTranslation();
  const gate = useLoginGate();
  const { user } = useAuth();
  const dest: Record<string, string> = {
    proof: demoHref(user?.role === 'viewer' ? '/commissioner' : '/records'),
    dashboard: demoHref(user?.role === 'ulb' ? '/ulb' : '/commissioner'),
    tour: demoHref('/home?tour=1'),
  };
  // Logged in, the "Log in" buttons open the dashboard instead.
  const CtaIcon = user ? LayoutDashboard : LogIn;
  const cta = {
    to: user ? dest.dashboard : LOGIN_URL,
    label: t(user ? 'landing.see.dashboard.cta' : 'landing.login'),
  };
  // The film is a separate file; if it or its poster is missing, the panel goes away.
  const [film, setFilm] = useState<'poster' | 'play' | 'gone'>('poster');
  const video = useRef<HTMLVideoElement>(null);
  const playFilm = () => {
    setFilm('play');
    video.current?.play().catch(() => setFilm('gone'));
  };
  // The play button unmounts; keep keyboard focus on the player, which is focusable once it shows its controls.
  useEffect(() => {
    if (film === 'play') video.current?.focus();
  }, [film]);
  const services: [string, LucideIcon, string, string][] = [
    ...MODULE_IDS.map((m): [string, LucideIcon, string, string] => ['checks', MODULE_ICON[m], t(`modules.${m}`), t(`landing.modules.desc.${m}`)]),
    ...PEOPLE.map(([k, Icon]): [string, LucideIcon, string, string] => ['people', Icon, t(`landing.modules.${k}`), t(`landing.modules.desc.${k}`)]),
  ];

  return (
    <div className="lpd relative isolate flex min-h-dvh flex-col">
      <a href="#main" className="sr-only z-50 rounded-lg bg-(--ink) px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        {t('app.skipToContent')}
      </a>
      <LandingBar />

      <main id="main" className="flex-1">
        <section aria-labelledby="hero-title" className="bg-(--dawn) pt-10 pb-16 lg:pt-16 lg:pb-24">
          <div className="mx-auto px-4 sm:px-6 grid max-w-7xl items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <h1 id="hero-title" className="display text-[3.5rem] leading-[1.02] sm:text-7xl lg:text-[5.5rem]">
                {t('welcome.title')}
              </h1>
              <p className="measure mt-6 text-xl sm:text-[1.375rem]">{t('landing.hero.purpose')}</p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <a href={cta.to} className="btn btn-primary">
                  <CtaIcon aria-hidden="true" className="size-5" />
                  {cta.label}
                </a>
                <a href="#day" className="btn btn-ghost">
                  {t('landing.hero.how')}
                  <ArrowRight aria-hidden="true" className="size-5" />
                </a>
              </div>
              {/* Most first-time visitors have no login yet: booking is their next step, offered as a quiet link. */}
              <a href={demoHref('/book')} className="link mt-5 inline-flex min-h-11 items-center gap-2">
                <CalendarDays aria-hidden="true" className="size-5" />
                {t('welcome.book')}
              </a>
              <ul className="mt-8 space-y-3 text-(--ink)">
                {PROMISES.map((k) => (
                  <li key={k} className="flex gap-3">
                    <Check aria-hidden="true" className="mt-1 size-5 shrink-0 text-(--neem)" strokeWidth={3} />
                    {t(`welcome.promise.${k}`)}
                  </li>
                ))}
              </ul>
            </div>
            <div className="relative mx-auto w-full max-w-lg lg:max-w-none">
              <img
                src={LANDMARKS.rajwada.file}
                alt={t('landing.photo.rajwada')}
                width={1200}
                height={1500}
                fetchPriority="high"
                decoding="async"
                className="arch aspect-[4/5] w-full object-cover sm:aspect-[5/6] lg:ml-auto lg:w-[88%]"
              />
              <div className="panel relative mx-4 -mt-28 p-5 sm:mr-auto sm:ml-0 sm:max-w-sm lg:absolute lg:bottom-10 lg:left-0 lg:mt-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-(--ink)">{t('landing.scene.bin')}</p>
                  <DemoBadge />
                </div>
                <ol className="mt-4 space-y-2.5">
                  {BIN_DAY.map(([k, label, cls]) => (
                    <li key={k} className="flex items-center gap-3">
                      <span className="w-24 shrink-0 text-[0.9375rem] font-bold text-(--ink) tabular">{t(`landing.day.${k}.time`)}</span>
                      <span className={`rounded-full px-3 py-1 text-[0.9375rem] font-semibold ${cls}`}>{t(label)}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="asks-title" className="bg-(--sand) py-20 lg:py-28">
          <div className="mx-auto px-4 sm:px-6 max-w-7xl">
            <Head id="asks" title={t('landing.asks.title')} />
            <div className="mt-12 border-t-2 border-(--ink)">
              <div className="hidden grid-cols-2 gap-10 border-b border-(--rule) py-4 font-bold text-(--ink) md:grid">
                <p>{t('welcome.asks')}</p>
                <p>{t('welcome.shows')}</p>
              </div>
              {ASKS.map((k) => (
                <div key={k} className="grid gap-3 border-b border-(--rule) py-7 md:grid-cols-2 md:gap-10">
                  <p className="display text-2xl leading-snug sm:text-[1.75rem]">
                    <span className="sr-only">{t('welcome.asks')}: </span>“{t(`landing.asks.${k}.ask`)}”
                  </p>
                  <p className="measure flex gap-3 text-(--ink)">
                    <ArrowRight aria-hidden="true" className="mt-1.5 size-5 shrink-0 text-(--terra-ink)" />
                    <span>
                      <span className="sr-only">{t('welcome.shows')}: </span>
                      {t(`landing.asks.${k}.show`)}
                    </span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="day" aria-labelledby="day-title" className="scroll-mt-32 bg-(--dawn) pt-20 pb-6 lg:pt-28">
          <div className="mx-auto px-4 sm:px-6 max-w-7xl">
            <Head id="day" title={t('landing.day.title')} body={t('landing.day.body')} />
            {film !== 'gone' && (
              <figure className="mx-auto mt-12 max-w-[1100px]">
                <div className="relative aspect-video overflow-hidden rounded-2xl bg-(--night)">
                  <video
                    ref={video}
                    src={`${FILM}.mp4`}
                    poster={`${FILM}.jpg`}
                    controls={film === 'play'}
                    muted
                    playsInline
                    preload="none"
                    aria-labelledby="film-title"
                    onError={() => setFilm('gone')}
                    className="absolute inset-0 size-full"
                  >
                    <track kind="captions" srcLang="en" label="English" src={`${import.meta.env.BASE_URL}landing/film/day-captions.vtt`} default={i18n.language === 'en'} />
                  </video>
                  {film === 'poster' && (
                    <button type="button" onClick={playFilm} aria-label={t('landing.film.play')} className="group absolute inset-0 grid place-items-center">
                      <img src={`${FILM}.jpg`} alt="" loading="lazy" onError={() => setFilm('gone')} className="absolute inset-0 size-full object-cover" />
                      <span className="relative grid size-24 place-items-center rounded-full bg-(--terra) text-white shadow-xl transition group-hover:scale-105 group-hover:bg-(--terra-deep)">
                        <Play aria-hidden="true" className="ml-1 size-10 fill-current" />
                      </span>
                    </button>
                  )}
                </div>
                <figcaption className="mt-4 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                  <span id="film-title" className="display text-2xl">
                    {t('landing.film.title')}
                  </span>
                  <span className="measure">{t('landing.film.body')}</span>
                </figcaption>
              </figure>
            )}
          </div>
        </section>

        <Suspense fallback={<div className="min-h-[600vh] bg-(--dawn)" />}>
          <DayStory />
        </Suspense>

        <section aria-labelledby="roles-title" className="bg-(--sand) py-20 lg:py-28">
          <div className="mx-auto px-4 sm:px-6 max-w-7xl">
            <Head id="roles" title={t('landing.roles.title')} body={t('landing.roles.body')} />
            <ul className="mt-12 border-t-2 border-(--ink)">
              {ROLES.map(([k, desc, beat]) => (
                <li key={k} className="grid gap-2 border-b border-(--rule) py-7 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-10">
                  <div>
                    <h3 className="display text-2xl sm:text-[1.75rem]">{t(`landing.how.flow.${k}.title`)}</h3>
                    <a href={`#at-${beat}`} className="link mt-1 inline-flex min-h-11 items-center text-[0.9375rem]">
                      {t('landing.roles.at', {
                        time: t(`landing.day.${beat}.time`),
                      })}
                    </a>
                  </div>
                  <p className="measure text-(--ink)">{t(desc)}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="modules-title" className="bg-(--paper) py-20 lg:py-28">
          <div className="mx-auto px-4 sm:px-6 max-w-7xl">
            <Head id="modules" title={t('landing.modules.title')} body={t('landing.modules.body')} />
            {(['checks', 'people'] as const).map((g) => (
              <div key={g} className="mt-14 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,3fr)] lg:gap-12">
                <h3 className="display text-2xl sm:text-3xl">{t(`landing.modules.groups.${g}`)}</h3>
                <ul className="grid gap-x-10 sm:grid-cols-2">
                  {services
                    .filter(([group]) => group === g)
                    .map(([, Icon, name, desc]) => (
                      <li key={name} className="flex gap-4 border-t border-(--rule) py-5">
                        <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#e5eee6] text-(--neem)">
                          <Icon className="size-6" />
                        </span>
                        <span>
                          <span className="block text-lg font-bold text-(--ink)">{name}</span>
                          <span className="mt-1 block">{desc}</span>
                        </span>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="levels-title" className="bg-(--eve) py-20 lg:py-28">
          <div className="mx-auto px-4 sm:px-6 max-w-7xl">
            <Head id="levels" title={t('landing.how.levelsTitle')} body={`${t('landing.how.body')} ${t('landing.levels.body')}`}>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <span className="font-bold text-(--ink)">{t('app.city')}</span>
                <DemoBadge />
              </div>
            </Head>
            <ol className="mt-12 grid items-end gap-3 sm:grid-cols-5">
              {LEVELS.map(([k, n], i) => (
                // Steps rise left to right, like a stepwell: each level holds more places than the one before.
                <li key={k} className="panel flex items-baseline gap-4 p-5 sm:min-h-(--h) sm:flex-col sm:items-start sm:justify-end sm:gap-0" style={{ '--h': `${7 + i * 2.5}rem` } as CSSProperties}>
                  <span className="display text-5xl tabular">{n}</span>
                  <span className="font-semibold text-(--ink) sm:mt-2">{t(`landing.how.levels.${k}`)}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="who-title" className="bg-(--sand) py-20 lg:py-28">
          <div className="mx-auto px-4 sm:px-6 max-w-7xl">
            <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
              <Head id="who" title={t('landing.who.title')} body={t('landing.who.body')} />
              <div className="grid gap-8 self-end sm:grid-cols-2">
                <div className="border-t-2 border-(--ink) pt-4">
                  <h3 className="text-xl font-bold text-(--ink)">{t('landing.who.hmsTitle')}</h3>
                  <p className="mt-2">{t('landing.who.hmsBody')}</p>
                </div>
                <div className="border-t-2 border-(--ink) pt-4">
                  <h3 className="text-xl font-bold text-(--ink)">{t('landing.who.apricityTitle')}</h3>
                  <p className="mt-2">{t('landing.who.apricityBody')}</p>
                </div>
              </div>
            </div>
            <p className="mt-14 font-semibold text-(--ink)">{t('landing.who.photos')}</p>
            <ul className="mt-5 grid grid-flow-dense auto-rows-[11rem] grid-cols-2 gap-3 sm:auto-rows-[13rem] lg:grid-cols-5">
              {MOSAIC_PHOTOS.map((p) => (
                <li key={p.id} className={`relative overflow-hidden rounded-2xl ${MOSAIC[p.id] ?? ''}`}>
                  <img src={p.file} alt="" width={800} height={600} loading="lazy" decoding="async" className="size-full object-cover" />
                  <span className="absolute bottom-2 left-2 max-w-[calc(100%-1rem)] rounded-lg bg-(--paper) px-2.5 py-1 text-[0.9375rem] font-semibold text-(--ink)">{t(`landing.photo.${p.id}`)}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="lang-title" className="bg-(--dawn) py-20 lg:py-28">
          <div className="mx-auto px-4 sm:px-6 grid max-w-7xl items-center gap-10 lg:grid-cols-2">
            <Head id="lang" title={t('landing.bilingual.title')} body={t('landing.bilingual.body')}>
              <div className="mt-6">
                <LangToggle />
              </div>
            </Head>
            <div className="grid gap-4">
              {(['en', 'hi'] as const).map((l) => (
                <p key={l} lang={l} className="panel display p-6 text-3xl leading-snug sm:text-4xl">
                  {t(`landing.bilingual.${l}`)}
                </p>
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="see-title" className="bg-(--sand) py-20 lg:py-28">
          <div className="mx-auto px-4 sm:px-6 max-w-7xl">
            <Head id="see" title={t('landing.see.title')} body={t('landing.see.body')} />
            <ul className="mt-12 grid gap-4 md:grid-cols-3">
              {GATED.map(([k, Icon]) => (
                <li key={k}>
                  {/* Logged in: the card goes straight to its page; logged out: it opens the "Please log in" dialog. */}
                  <Gated to={user && dest[k]} onGate={gate.open}>
                    <Icon aria-hidden="true" className="size-7 text-(--neem)" />
                    <span className="mt-4 text-xl font-bold text-(--ink)">{t(`landing.see.${k}.title`)}</span>
                    <span className="mt-2 flex-1">{t(`landing.see.${k}.body`)}</span>
                    <span className="mt-5 inline-flex items-center gap-1.5 font-bold text-(--terra-ink)">
                      {t(`landing.see.${k}.cta`)}
                      <ArrowRight aria-hidden="true" className="size-5 transition group-hover:translate-x-1" />
                    </span>
                  </Gated>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="faq-title" className="bg-(--paper) py-20 lg:py-28">
          <div className="mx-auto px-4 sm:px-6 grid max-w-7xl gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <Head id="faq" title={t('landing.faq.title')} />
            <div className="border-t-2 border-(--ink)">
              {FAQ.map((k) => (
                <details key={k} className="group border-b border-(--rule)">
                  <summary className="flex min-h-16 cursor-pointer items-center justify-between gap-4 py-4 text-lg font-bold text-(--ink)">
                    {t(`landing.faq.${k}.q`)}
                    <ChevronDown aria-hidden="true" className="size-6 shrink-0 text-(--terra-ink) transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="measure pb-6">{t(`landing.faq.${k}.a`)}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="close-title" className="night relative overflow-hidden bg-(--night) py-24 text-(--night-soft) lg:py-32">
          {/* The day ends: the sun from the time rail, setting. */}
          <div aria-hidden="true" className="absolute right-[8%] -bottom-32 hidden size-80 rounded-full bg-(--marigold) lg:block" />
          <div className="relative mx-auto px-4 sm:px-6 max-w-7xl">
            <h2 id="close-title" className="display max-w-4xl text-[2.75rem] leading-[1.05] sm:text-6xl lg:text-7xl">
              {t('landing.close.title')}
            </h2>
            <p className="measure mt-6 text-xl">{t('book.body')}</p>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              <a href={demoHref('/book')} className="btn btn-primary">
                <CalendarDays aria-hidden="true" className="size-5" />
                {t('landing.footer.book')}
              </a>
              <a href={cta.to} className="btn btn-ghost">
                <CtaIcon aria-hidden="true" className="size-5" />
                {cta.label}
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="night bg-(--night) text-(--night-soft)">
        <div className="mx-auto max-w-7xl space-y-4 border-t border-[#44403c] px-4 py-10 text-base sm:px-6">
          <p className="flex flex-wrap gap-x-3 gap-y-1">
            <span className="font-bold text-(--night-text)">{t('landing.footer.powered')}</span>
            <span aria-hidden="true">·</span>
            <span>{t('landing.footer.company')}</span>
          </p>
          <details className="group">
            <summary className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded font-bold text-(--night-text)">
              <ChevronDown aria-hidden="true" className="size-5 transition-transform group-open:rotate-180" />
              {t('landing.footer.credits')}
            </summary>
            <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
              {ALL_PHOTOS.map((p) => (
                <li key={p.id}>
                  <a href={p.sourceUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-(--night-link) underline underline-offset-2">
                    {t(`landing.photo.${p.id}`)}
                  </a>{' '}
                  {t('landing.footer.by', { author: p.author })} ·{' '}
                  <a href={p.licenceUrl} target="_blank" rel="noopener noreferrer license" className="text-(--night-link) underline underline-offset-2">
                    {p.licence}
                  </a>
                  {', '}
                  {t('landing.footer.source')}
                </li>
              ))}
            </ul>
            <p className="mt-2">{t('landing.footer.changed')}</p>
          </details>
        </div>
      </footer>

      <LoginGate gate={gate} />
    </div>
  );
}
