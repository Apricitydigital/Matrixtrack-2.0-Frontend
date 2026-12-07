import { Fragment, lazy, Suspense, useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  BadgeCheck,
  Camera,
  ChevronRight,
  ClipboardList,
  Factory,
  Images,
  Landmark as LandmarkIcon,
  LayoutDashboard,
  LayoutGrid,
  LogIn,
  PlayCircle,
  ScanFace,
  Sparkles,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import { HERO_SLIDES, LANDMARKS, type Landmark } from '../data/landmarks';
import { MODULE_ICON, MODULE_TINT } from '../lib/modules';
import { MODULE_IDS } from '../types';
import { LandingBar } from '../features/landing/LandingBar';
import { LoginGate, useLoginGate } from '../features/landing/LoginGate';
import type { Info, View } from '../features/landing/CardDialog';
import { useAuth } from '../lib/auth';
import { demoHref, LOGIN_URL } from '../config';

// Own chunk: framer-motion stays out of the first page load. Always rendered, so it loads right after the page.
const CardDialog = lazy(() => import('../features/landing/CardDialog'));
const SLIDE_MS = 7000;
const LEVELS = ['city', 'zones', 'wards', 'beats', 'assets'] as const;
const FLOW: [string, LucideIcon][] = [
  ['daroga', Camera],
  ['ai', Sparkles],
  ['si', BadgeCheck],
  ['ulb', ClipboardList],
  ['iec', Wrench],
  ['commissioner', LandmarkIcon],
];
const FLOW_TINT = ['bg-gradient-to-br from-teal to-[#2e8f7d]', 'bg-gradient-to-br from-[#4cc3e0] to-[#1f8fb0]', 'bg-gradient-to-br from-[#4a9af0] to-[#2a78d6]', 'bg-gradient-to-br from-[#f0b650] to-[#e0702c]', 'bg-gradient-to-br from-[#f08a96] to-[#d03b3b]', 'bg-gradient-to-br from-[#3b6378] to-[#1f3a4d]'];
const EXTRA_MODULES: [string, LucideIcon, string][] = [
  ['attendance', ScanFace, 'bg-fixed-wash text-[#1f5fae]'],
  ['plant', Factory, 'bg-hero text-steel'],
];
const PROMISES: [string, LucideIcon][] = [
  ['city', LayoutGrid],
  ['proof', Camera],
  ['fix', Wrench],
];
const GATED: [string, LucideIcon][] = [
  ['proof', Images],
  ['dashboard', LayoutDashboard],
  ['tour', PlayCircle],
];
const ALL_PHOTOS: Landmark[] = Object.values(LANDMARKS);

const ACCENT: Record<string, { band: string; bar: string }> = {
  who: { band: 'via-[#5fd3b8]/30', bar: 'border-l-[#2fb597]' },
  what: { band: 'via-[#7cb8f5]/30', bar: 'border-l-[#2a78d6]' },
  how: { band: 'via-[#8fd3ec]/30', bar: 'border-l-[#1f8fb0]' },
  modules: { band: 'via-[#f6c978]/35', bar: 'border-l-[#e0902c]' },
  see: { band: 'via-[#f59aa8]/30', bar: 'border-l-[#d9485f]' },
};

function Section({ id, children }: { id: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`bg-gradient-to-b from-transparent ${ACCENT[id].band} to-transparent px-4 py-12 sm:px-6 sm:py-20`}>
      <div className="reveal mx-auto max-w-6xl">{children}</div>
    </section>
  );
}

function SectionHead({ id, k }: { id: string; k: string }) {
  const { t } = useTranslation();
  return (
    <div className={`max-w-3xl rounded-card border border-l-8 border-white/70 ${ACCENT[id].bar} bg-white/95 p-5 shadow-card backdrop-blur-md sm:p-7`}>
      <p className="text-eyebrow text-teal-ink">{t(`landing.${k}.eyebrow`)}</p>
      <h2 id={`${id}-title`} className="mt-2 text-3xl leading-tight font-extrabold tracking-tight sm:text-4xl">
        {t(`landing.${k}.title`)}
      </h2>
      <p className="mt-3 text-base leading-relaxed text-navy-soft sm:text-lg">{t(`landing.${k}.body`)}</p>
    </div>
  );
}

const tile = 'lp-glass lp-spot rounded-card border border-white/70 p-5 transition duration-300 hover:-translate-y-0.5';

function Gated({ to, onGate, children }: { to: string | null; onGate: (e: { currentTarget: HTMLElement }) => void; children: ReactNode }) {
  const cls = `${tile} card-link flex h-full w-full flex-col items-start text-left hover:border-teal`;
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
  const { t } = useTranslation();
  const gate = useLoginGate();
  const { user } = useAuth();
  const dest: Record<string, string> = { proof: demoHref(user?.role === 'viewer' ? '/commissioner' : '/records'), dashboard: demoHref(user?.role === 'ulb' ? '/ulb' : '/commissioner'), tour: demoHref('/home?tour=1') };
  // Logged in, the "Log in" buttons open the dashboard instead.
  const CtaIcon = user ? LayoutDashboard : LogIn;
  const cta = { to: user ? dest.dashboard : LOGIN_URL, label: t(user ? 'landing.see.dashboard.cta' : 'landing.login') };
  const [view, setView] = useState<View | null>(null);
  const pop = (list: Info[], i: number, from: HTMLElement) => setView({ list, i, from });
  const flowInfos: Info[] = FLOW.map(([k, Icon], i) => ({ title: t(`landing.how.flow.${k}.title`), body: t(`landing.how.flow.${k}.body`), Icon, tint: FLOW_TINT[i], scene: k }));
  const mods = [
    ...MODULE_IDS.map((m) => [m, MODULE_ICON[m], MODULE_TINT[m], t(`modules.${m}`)] as const),
    ...EXTRA_MODULES.map(([k, Icon, tint]) => [k, Icon, tint, t(`landing.modules.${k}`)] as const),
  ];
  const modInfos: Info[] = mods.map(([k, Icon, , label], i) => ({ title: label, body: t(`landing.modules.desc.${k}`), Icon, tint: FLOW_TINT[i % FLOW_TINT.length] }));
  const [slide, setSlide] = useState(0);
  // Only the first hero photo loads at once; each next one loads after the one before it is shown.
  const [loaded, setLoaded] = useState(1);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      setSlide((s) => (s + 1) % HERO_SLIDES.length);
    }, SLIDE_MS);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (slide) setLoaded((l) => Math.max(l, Math.min(slide + 2, HERO_SLIDES.length)));
  }, [slide]);

  return (
    <div
      className="relative isolate flex min-h-dvh flex-col bg-page"
      onPointerMove={(e) => {
        // Cursor glow: the card under the pointer learns where the pointer is.
        const c = (e.target as HTMLElement).closest<HTMLElement>('.lp-spot');
        if (!c) return;
        const b = c.getBoundingClientRect();
        c.style.setProperty('--mx', `${e.clientX - b.left}px`);
        c.style.setProperty('--my', `${e.clientY - b.top}px`);
      }}
    >
      <div aria-hidden="true" className="lp-progress fixed inset-x-0 top-0 z-40 h-0.5 bg-gradient-to-r from-teal to-blue" />
      {/* One fixed photo layer for the whole page, so sections never show a seam. Photos stay sharp. */}
      <div aria-hidden="true" className="fixed inset-0 -z-10">
        {HERO_SLIDES.slice(0, loaded).map((p, i) => (
          <img
            key={p.id}
            src={p.file}
            alt=""
            decoding="async"
            fetchPriority={i === 0 ? 'high' : 'low'}
            onLoad={i === 0 ? () => setLoaded((l) => Math.max(l, 2)) : undefined}
            className={`absolute inset-0 size-full object-cover ease-in-out ${i === slide ? 'scale-110 opacity-100 [transition:opacity_1.6s,transform_12s_ease-out]' : 'scale-100 opacity-0 [transition:opacity_1.6s,transform_0s_1.6s]'}`}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-b from-[#dff0ec]/85 via-[#e8eef9]/88 to-[#d9e6f5]/90" />
      </div>
      <a href="#main" className="sr-only z-50 rounded-lg bg-navy px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        {t('app.skipToContent')}
      </a>
      <LandingBar />

      <main id="main" className="flex-1">
        {/* Hero: a navy-to-teal tint over the sharp photo that fades out at the bottom. */}
        <section aria-labelledby="hero-title" className="relative flex min-h-[calc(100dvh-4rem)] items-center bg-gradient-to-b from-[#1b2a6b]/80 via-[#0f4a5e]/65 to-transparent px-4 py-16 overflow-hidden text-white sm:px-6 [&_:focus-visible]:outline-white">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="blob absolute -top-24 -left-20 size-96 rounded-full bg-[#4a9af0]/45 blur-3xl" />
            <div className="blob absolute top-1/3 -right-24 size-[28rem] rounded-full bg-[#2fb597]/40 blur-3xl [animation-delay:-6s]" />
            <div className="blob absolute -bottom-24 left-1/3 size-80 rounded-full bg-[#f0b650]/35 blur-3xl [animation-delay:-12s]" />
          </div>
          <div className="relative mx-auto w-full max-w-6xl">
            <p className="lp-in text-eyebrow inline-block rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-[#9ff0d8] shadow-[inset_0_1px_0_rgb(255_255_255/0.25)] backdrop-blur-md">{t('landing.hero.eyebrow')}</p>
            <h1 id="hero-title" className="mt-4 max-w-4xl text-4xl leading-[1.08] font-extrabold tracking-tight text-white sm:text-6xl lg:text-7xl">
              {t('welcome.title')
                .split(' ')
                .map((w, i) => (
                  // space outside the span: inline-block .lp-word drops trailing whitespace
                  <Fragment key={i}>
                    <span className="lp-word" style={{ '--w': i + 1 } as CSSProperties}>{w}</span>{' '}
                  </Fragment>
                ))}
            </h1>
            <p style={{ '--w': 9 } as CSSProperties} className="lp-in mt-5 max-w-2xl text-lg leading-relaxed text-white/90 sm:text-xl">{t('landing.hero.purpose')}</p>
            <div style={{ '--w': 11 } as CSSProperties} className="lp-in mt-9 flex flex-col gap-3 sm:flex-row">
              <a href={cta.to} className="lp-shine inline-flex h-13 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#8fe0cb] to-[#7cc4f2] px-7 text-lg font-bold text-[#0b2b3c] shadow-lg transition hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0 active:scale-[0.98]">
                <CtaIcon aria-hidden="true" className="size-5" />
                {cta.label}
              </a>
              <a href="#how" className="inline-flex h-13 items-center justify-center gap-2 rounded-full border border-white/60 bg-white/10 px-7 text-lg font-semibold text-white backdrop-blur-md transition hover:bg-white/20 active:scale-[0.98]">
                {t('landing.hero.how')}
                <ArrowRight aria-hidden="true" className="size-5" />
              </a>
            </div>
          </div>
          <p aria-hidden="true" className="absolute right-4 bottom-4 left-4 text-right text-xs font-medium text-white/80 sm:right-6">
            {t('landing.photoOf', { place: t(`landing.photo.${HERO_SLIDES[slide].id}`) })}
          </p>
        </section>

        <Section id="who">
          <SectionHead id="who" k="who" />
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <div className={tile}>
              <h3 className="text-lg font-bold">{t('landing.who.hmsTitle')}</h3>
              <p className="mt-2 leading-relaxed">{t('landing.who.hmsBody')}</p>
            </div>
            <div className={tile}>
              <h3 className="text-lg font-bold">{t('landing.who.apricityTitle')}</h3>
              <p className="mt-2 leading-relaxed">{t('landing.who.apricityBody')}</p>
            </div>
          </div>
        </Section>

        <Section id="what">
          <SectionHead id="what" k="what" />
          <ul className="mt-8 grid gap-4 md:grid-cols-3">
            {PROMISES.map(([k, Icon], i) => (
              <li key={k} className={tile}>
                <span aria-hidden="true" className={`grid size-11 place-items-center rounded-xl text-white shadow-md ${FLOW_TINT[i * 2]}`}>
                  <Icon className="size-5" />
                </span>
                <p className="mt-4 text-lg leading-snug font-semibold text-navy">{t(`welcome.promise.${k}`)}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="how">
          <SectionHead id="how" k="how" />
          <div className={`${tile} mt-8`}>
            <h3 className="text-lg font-bold">{t('landing.how.levelsTitle')}</h3>
            <ol className="mt-4 flex flex-wrap items-center gap-2">
              {LEVELS.map((k, i) => (
                <li key={k} className="chip-pop flex items-center gap-2" style={{ '--i': i } as CSSProperties}>
                  <span className="rounded-full bg-teal-wash px-3.5 py-2 text-sm font-semibold text-navy ring-1 ring-line">{t(`landing.how.levels.${k}`)}</span>
                  {i < LEVELS.length - 1 && <ChevronRight aria-hidden="true" className="size-4 text-muted" />}
                </li>
              ))}
            </ol>
          </div>
          <h3 className="mt-10 inline-block rounded-full bg-white/85 px-4 py-1.5 text-lg font-bold shadow-card backdrop-blur-md">{t('landing.how.flowTitle')}</h3>
          <ol className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FLOW.map(([k, Icon], i) => (
              <li key={k} className="lp-stagger" style={{ '--i': i } as CSSProperties}>
               <button
                type="button"
                onClick={(e) => pop(flowInfos, i, e.currentTarget)}
                className={`${tile} card-link flex h-full w-full gap-4 text-left`}
               >
                <span aria-hidden="true" className={`relative grid size-11 shrink-0 place-items-center rounded-xl text-white shadow-md ${FLOW_TINT[i]}`}>
                  <Icon className="size-5" />
                  <span className="pulse-ring absolute -top-2 -right-2 grid size-6 place-items-center rounded-full bg-navy text-xs font-bold text-white">{i + 1}</span>
                </span>
                <span className="min-w-0">
                  <span className="block font-bold text-navy">{t(`landing.how.flow.${k}.title`)}</span>
                  <span className="mt-1 block text-sm leading-relaxed sm:text-base">{t(`landing.how.flow.${k}.body`)}</span>
                </span>
               </button>
              </li>
            ))}
          </ol>
        </Section>

        <Section id="modules">
          <SectionHead id="modules" k="modules" />
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {mods.map(([k, Icon, , label], i) => (
              <li key={k}>
                <button
                  type="button"
                  onClick={(e) => pop(modInfos, i, e.currentTarget)}
                  className={`${tile} card-link block h-full w-full text-left`}
                >
                  <span aria-hidden="true" className={`grid size-11 place-items-center rounded-xl text-white shadow-md ${modInfos[i].tint}`}>
                    <Icon className="size-5" />
                  </span>
                  <p className="mt-4 font-bold text-navy">{label}</p>
                  <p className="mt-1 text-sm leading-relaxed text-navy-soft">{t(`landing.modules.desc.${k}`)}</p>
                </button>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="see">
          <SectionHead id="see" k="see" />
          <ul className="mt-8 grid gap-4 md:grid-cols-3">
            {GATED.map(([k, Icon]) => (
              <li key={k}>
                {/* Logged in: the card goes straight to its page; logged out: it opens the "Please log in" dialog. */}
                <Gated to={user && dest[k]} onGate={gate.open}>
                  <span aria-hidden="true" className="grid size-11 place-items-center rounded-xl bg-navy text-white">
                    <Icon className="size-5" />
                  </span>
                  <span className="mt-4 text-lg font-bold text-navy">{t(`landing.see.${k}.title`)}</span>
                  <span className="mt-1 flex-1 text-sm leading-relaxed sm:text-base">{t(`landing.see.${k}.body`)}</span>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-ink">
                    {t(`landing.see.${k}.cta`)}
                    <ArrowRight aria-hidden="true" className="size-4" />
                  </span>
                </Gated>
              </li>
            ))}
          </ul>
          <div className="mt-10 text-center">
            <a href={cta.to} className="lp-shine inline-flex h-13 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-navy to-[#2a78d6] px-8 shadow-lg transition hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] text-lg font-bold text-white sm:w-auto">
              <CtaIcon aria-hidden="true" className="size-5" />
              {cta.label}
            </a>
          </div>
        </Section>
      </main>

      <footer className="bg-card/90 backdrop-blur-md">
        <div className="mx-auto max-w-6xl space-y-3 px-4 py-8 text-sm text-muted sm:px-6">
          <p className="flex flex-wrap gap-x-3 gap-y-1">
            <span className="font-semibold text-navy">{t('landing.footer.powered')}</span>
            <span aria-hidden="true">·</span>
            <span>{t('landing.footer.company')}</span>
            <span aria-hidden="true">·</span>
            <a href={demoHref('/book')} className="font-semibold text-teal-ink underline underline-offset-2">
              {t('landing.footer.book')}
            </a>
          </p>
          <details className="group">
            <summary className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded font-semibold text-navy">
              <ChevronRight aria-hidden="true" className="size-4 transition-transform group-open:rotate-90" />
              {t('landing.footer.credits')}
            </summary>
            <ul className="mt-2 grid gap-1.5 text-xs sm:grid-cols-2">
              {ALL_PHOTOS.map((p) => (
                <li key={p.id}>
                  <a href={p.sourceUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-teal-ink underline underline-offset-2">
                    {t(`landing.photo.${p.id}`)}
                  </a>{' '}
                  {t('landing.footer.by', { author: p.author })} ·{' '}
                  <a href={p.licenceUrl} target="_blank" rel="noopener noreferrer license" className="underline underline-offset-2">
                    {p.licence}
                  </a>
                  {', '}
                  {t('landing.footer.source')}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs">{t('landing.footer.changed')}</p>
          </details>
        </div>
      </footer>

      <LoginGate gate={gate} />
      <Suspense fallback={null}>
        <CardDialog view={view} go={(i) => setView((v) => v && { ...v, i })} done={() => setView(null)} />
      </Suspense>
    </div>
  );
}
