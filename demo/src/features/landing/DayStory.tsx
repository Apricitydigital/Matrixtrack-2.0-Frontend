import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, useInView, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import { AlertTriangle, CalendarDays, CheckCircle2, Sun, Wrench, XCircle } from 'lucide-react';
import { demoHref } from '../../config';
import { LANDMARKS, type Landmark } from '../../data/landmarks';
import { DemoBadge } from '../../components/layout/DemoBadge';
import { FlowScene } from './FlowScene';

// Own chunk (lazy in LandingPage): framer-motion and the scenes stay out of the first page load.
// Sample figures are the demo city's (api-data/demo: attendance-today, plants last 7 days), shown with the Illustrative data badge.
const TONE = {
  dawn: 'bg-(--dawn)',
  mid: 'bg-(--sand)',
  eve: 'bg-(--eve)',
  night: 'night bg-(--night)',
} as const;
// `side`: one scene sits beside the text card; otherwise the text card takes the full row and the visuals pair up below it.
type Beat = {
  k: string;
  photo: Landmark;
  tone: keyof typeof TONE;
  scenes?: string[];
  cards?: () => ReactNode[];
  side?: boolean;
};
const BEATS: Beat[] = [
  {
    k: 'dawn',
    photo: LANDMARKS.hawaMahal,
    tone: 'dawn',
    cards: () => [<AttendanceCard key="a" />],
  },
  {
    k: 'photo',
    photo: LANDMARKS.indiaGate,
    tone: 'dawn',
    scenes: ['daroga', 'ai'],
    cards: () => [<PhotoCheck key="p" />],
  },
  {
    k: 'si',
    photo: LANDMARKS.charminar,
    tone: 'mid',
    scenes: ['si'],
    side: true,
  },
  { k: 'fix', photo: LANDMARKS.gateway, tone: 'mid', scenes: ['ulb', 'iec'] },
  {
    k: 'plant',
    photo: LANDMARKS.howrah,
    tone: 'eve',
    cards: () => [<PlantCard key="p" />],
  },
  {
    k: 'night',
    photo: LANDMARKS.goldenTemple,
    tone: 'night',
    scenes: ['commissioner'],
    cards: () => CommissionerCards(),
  },
];
const LAST = BEATS.length - 1;
const railTop = (p: number) => `calc(22px + ${p} * (100% - 44px))`;

/** Card shell for the product screens: title, the Illustrative data badge, content. */
function Screen({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="panel p-5 text-(--ink-soft) sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-lg font-bold text-(--ink)">{title}</h4>
        <DemoBadge />
      </div>
      <div className="mt-4">{children}</div>
    </div>
  );
}

const Kpi = ({ label, value, sub }: { label: string; value: string; sub?: string }) => (
  <div className="border-t-2 border-(--rule) pt-3">
    <p className="text-base font-semibold">{label}</p>
    <p className="display mt-1 text-4xl tabular">{value}</p>
    {sub && <p className="mt-1 text-base">{sub}</p>}
  </div>
);

function AttendanceCard() {
  const { t } = useTranslation();
  return (
    <Screen title={t('attendance.title')}>
      <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
        <Kpi label={t('attendance.kpi.rate')} value="91%" sub={t('attendance.kpi.rateSub', { n: '1,800' })} />
        <Kpi label={t('attendance.kpi.present')} value="1,637" />
        <Kpi label={t('attendance.kpi.crew')} value="570" sub={t('attendance.kpi.crewSub', { n: 80 })} />
        <Kpi label={t('attendance.kpi.outside')} value="23" sub={t('attendance.kpi.outsideSub')} />
      </div>
      <div className="mt-5 flex gap-3 rounded-xl bg-[#fbf1dc] p-4 text-(--ink)">
        <AlertTriangle aria-hidden="true" className="mt-1 size-5 shrink-0 text-(--terra-ink)" />
        <p>
          <span className="block font-bold">{t('attendance.callout.title', { n: 23 })}</span>
          {t('attendance.callout.body')}
        </p>
      </div>
    </Screen>
  );
}

function PhotoCheck() {
  const { t } = useTranslation();
  const shot = (file: string, ok: boolean) => (
    <figure className={`overflow-hidden rounded-xl border-2 ${ok ? 'border-(--neem)' : 'border-(--terra-ink)'} bg-(--paper)`}>
      <img src={`${import.meta.env.BASE_URL}demo-photos/${file}`} alt="" width={400} height={300} loading="lazy" className="aspect-[4/3] w-full object-cover" />
      <figcaption className="flex items-start gap-2 p-3 text-(--ink)">
        {ok ? <CheckCircle2 aria-hidden="true" className="mt-1 size-5 shrink-0 text-(--neem)" /> : <XCircle aria-hidden="true" className="mt-1 size-5 shrink-0 text-(--terra-ink)" />}
        <span>
          <span className={`block font-bold ${ok ? 'text-(--neem)' : 'text-(--terra-ink)'}`}>{t(`welcome.photoCheck.${ok ? 'accepted' : 'rejected'}`)}</span>
          {t(`welcome.photoCheck.${ok ? 'acceptedNote' : 'rejectedNote'}`)}
        </span>
      </figcaption>
    </figure>
  );
  return (
    <Screen title={t('welcome.photoCheck.title')}>
      <p className="font-semibold text-(--ink)">{t('welcome.photoCheck.task')}</p>
      <div className="mt-4 grid gap-4 min-[480px]:grid-cols-2">
        {shot('litter_bins-clean.svg', true)}
        {shot('toilet-clean.svg', false)}
      </div>
    </Screen>
  );
}

// Plants over the product's 7-day window (lib/plants.ts plantTotals, d = 1..7) of the demo data:
// 1,682 MT received = 436 recovered + 538 reject + 708 process loss; Plant 1 sent nothing on day 4, so 19 of 21 plant-days.
const RECEIVED = 1682;
const SPLIT: [string, number, string][] = [
  ['recovered', 436, 'bg-(--neem)'],
  ['reject', 538, 'bg-(--terra)'],
  ['loss', 708, 'bg-[#a8957a]'],
];
function PlantCard() {
  const { t } = useTranslation();
  return (
    <Screen title={`${t('plants.title')} · ${t('plants.range.d7')}`}>
      <div className="grid gap-x-6 gap-y-5 sm:grid-cols-3">
        <Kpi label={t('plants.kpi.received')} value={t('plants.mt', { n: '1,682' })} />
        <Kpi label={t('plants.kpi.recovered')} value={t('plants.mt', { n: 436 })} />
        <Kpi label={t('plants.kpi.recovery')} value="26%" sub={t('plants.kpi.reportingSub', { a: 19, b: 21 })} />
      </div>
      <p className="mt-5 flex gap-3 rounded-xl bg-[#fbf1dc] p-4 text-(--ink)">
        <AlertTriangle aria-hidden="true" className="mt-1 size-5 shrink-0 text-(--terra-ink)" />
        {t('plants.gaps', { n: 2 })}
      </p>
      <p className="mt-6 font-bold text-(--ink)">{t('plants.flow.title')}</p>
      <p className="mt-1">{t('plants.flow.body')}</p>
      <div className="mt-3 flex h-4 overflow-hidden rounded-full" aria-hidden="true">
        {SPLIT.map(([k, n, c]) => (
          <span key={k} className={c} style={{ width: `${(n / RECEIVED) * 100}%` }} />
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[0.9375rem] text-(--ink)">
        {SPLIT.map(([k, n, c]) => (
          <li key={k} className="flex items-center gap-2">
            <span aria-hidden="true" className={`size-3 rounded-full ${c}`} />
            {t(`plants.kpi.${k}`)}: <span className="font-bold tabular">{t('plants.mt', { n })}</span>
          </li>
        ))}
      </ul>
    </Screen>
  );
}

function CommissionerCards() {
  return [<InBriefCard key="b" />, <PackCard key="p" />];
}

function InBriefCard() {
  const { t } = useTranslation();
  return (
    <Screen title={t('brief.title')}>
      <ul className="space-y-3 text-(--ink)">
        <li className="flex gap-3">
          <CheckCircle2 aria-hidden="true" className="mt-1 size-5 shrink-0 text-(--neem)" />
          <span>
            <b className="tabular">78%</b> {t('brief.clean', { days: 7 })}
          </span>
        </li>
        <li className="flex gap-3">
          <AlertTriangle aria-hidden="true" className="mt-1 size-5 shrink-0 text-(--terra-ink)" />
          <span>
            {t('brief.lowWards', { count: 3, pct: 60 })} {t('brief.startWith')} <b>{t('landing.day.wards')}</b>.
          </span>
        </li>
        <li className="flex gap-3">
          <Wrench aria-hidden="true" className="mt-1 size-5 shrink-0 text-(--terra-ink)" />
          <span>
            <b>{t('brief.openCases', { n: 23 })}</b> {t('brief.openRest', { esc: 5, fixed: 41 })}
          </span>
        </li>
      </ul>
    </Screen>
  );
}

function PackCard() {
  const { t } = useTranslation();
  const decisions = [t('pack.decide.cases', { n: 23, esc: 5 }), t('pack.decide.zone', { zone: t('landing.day.zone'), pct: 58 }), t('pack.decide.ward', { ward: t('landing.day.ward'), score: 41 })];
  return (
    <Screen title={t('pack.title')}>
      <p>{t('pack.sub')}</p>
      <ol className="mt-4 divide-y divide-(--rule) border-y border-(--rule)">
        {decisions.map((d, i) => (
          <li key={d} className="flex items-baseline gap-4 py-3 font-semibold text-(--ink)">
            <span className="display text-2xl text-(--terra-ink)">{i + 1}</span>
            {d}
          </li>
        ))}
      </ol>
      <p className="mt-3">{t('pack.note')}</p>
    </Screen>
  );
}

/** A FlowScene that replays each time it comes into view and holds still off-screen. */
function Scene({ k }: { k: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.5 });
  const [run, setRun] = useState(0);
  useEffect(() => {
    if (inView) setRun((r) => r + 1);
  }, [inView]);
  return (
    <div ref={ref} className={run && !inView ? 'lp-hold' : undefined}>
      <FlowScene key={run} k={k} />
    </div>
  );
}

function BeatBlock({ b }: { b: Beat }) {
  const { t } = useTranslation();
  const reduce = useReducedMotion();
  const night = b.tone === 'night';
  const items = [...(b.scenes ?? []).map((s) => <Scene key={s} k={s} />), ...(b.cards?.() ?? [])];
  return (
    <section id={`at-${b.k}`} aria-labelledby={`at-${b.k}-title`} className={`${TONE[b.tone]} scroll-mt-32 py-14 lg:py-16`}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:pl-44">
        {/* The photo opens like a window as it scrolls in. */}
        <motion.figure
          initial={reduce ? false : { clipPath: 'inset(10% 8% 10% 8% round 16px)' }}
          whileInView={{ clipPath: 'inset(0% 0% 0% 0% round 16px)' }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="overflow-hidden rounded-2xl"
        >
          <img src={b.photo.file} alt={t(`landing.photo.${b.photo.id}`)} width={1600} height={900} loading="lazy" decoding="async" className="aspect-[4/3] w-full object-cover sm:aspect-[21/9]" />
        </motion.figure>
        {/* Text card overlaps the photo's foot; the product screens and scenes fill the grid beside and below it. */}
        <div className="grid items-start gap-6 pt-8 md:grid-cols-2">
          <div
            className={`relative mx-3 -mt-24 rounded-2xl p-6 sm:mx-8 sm:-mt-32 sm:p-9 ${b.side ? 'md:mr-0' : 'md:col-span-2 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-x-10'} ${night ? 'bg-[#292524] text-(--night-soft)' : 'panel'}`}
          >
            <div>
              <p className="flex flex-wrap items-center gap-x-3 text-lg font-bold">
                <span aria-hidden="true" className="size-3 rounded-full bg-(--marigold)" />
                <span className={night ? 'text-(--night-text)' : 'text-(--ink)'}>{t(`landing.day.${b.k}.time`)}</span>
                <span className="text-[0.9375rem] font-semibold">· {t(`landing.photo.${b.photo.id}`)}</span>
              </p>
              <h3 id={`at-${b.k}-title`} className="display mt-3 text-3xl leading-tight sm:text-[2.6rem]">
                {t(`landing.day.${b.k}.title`)}
              </h3>
            </div>
            <p className={`measure mt-4 ${b.side ? '' : 'lg:mt-10'}`}>{t(`landing.day.${b.k}.body`)}</p>
          </div>
          {/* An odd one out takes the whole row, so the grid has no holes. */}
          {items.map((item, i) => (
            <div key={i} className={!b.side && items.length % 2 && i === items.length - 1 ? 'md:col-span-2' : undefined}>
              {item}
            </div>
          ))}
        </div>
        {/* The day ends on the decision the reader can take: see it on their own city. */}
        {night && (
          <div className="mt-12">
            <a href={demoHref('/book')} className="btn btn-primary">
              <CalendarDays aria-hidden="true" className="size-5" />
              {t('welcome.book')}
            </a>
          </div>
        )}
      </div>
    </section>
  );
}

/** "A Day in the City": six beats from 6 am to 8 pm, with a sun that moves along a time rail as you scroll. */
export default function DayStory() {
  const { t } = useTranslation();
  const reduce = useReducedMotion();
  const story = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  // Where each beat starts, as a share of the story, so the sun reaches each time mark as its beat reaches mid-screen.
  const [stops, setStops] = useState(() => BEATS.map((_, i) => i / BEATS.length));
  useLayoutEffect(() => {
    const el = story.current;
    if (!el) return;
    const measure = () => {
      const top = el.getBoundingClientRect().top;
      const h = el.offsetHeight || 1;
      setStops(Array.from(el.querySelectorAll(':scope > section'), (s) => (s.getBoundingClientRect().top - top) / h));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const { scrollYProgress } = useScroll({
    target: story,
    offset: ['start center', 'end center'],
  });
  const smooth = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 30,
    restDelta: 0.001,
  });
  const pos = useTransform(
    smooth,
    stops,
    BEATS.map((_, i) => i / LAST),
  );
  const sunY = useTransform(pos, (p) => `${p * 100}%`);
  const sunTop = useTransform(pos, railTop);
  // One source for "now": the label and the highlighted mark follow the same value as the sun.
  useMotionValueEvent(pos, 'change', (p) => setActive(Math.round(p * LAST)));
  const still = `${(active / LAST) * 100}%`;

  return (
    <div ref={story} className="relative">
      {/* The rail floats over the beats: a sticky strip on phones, a sticky column from lg. Solid, so it reads on every ground. */}
      <nav aria-label={t('landing.day.rail')} className="pointer-events-none absolute inset-0 z-20">
        <div className="pointer-events-auto sticky top-16 border-b border-(--rule) bg-(--paper) px-4 py-2.5 lg:hidden">
          <div className="mx-auto flex max-w-3xl items-center gap-3">
            <span className="w-24 shrink-0 font-bold text-(--ink) tabular">{t(`landing.day.${BEATS[active].k}.time`)}</span>
            <div className="relative h-1.5 flex-1 rounded-full bg-[#ede4d6]">
              <motion.span
                aria-hidden="true"
                style={{ left: reduce ? still : sunY }}
                className="absolute top-1/2 grid size-7 -translate-1/2 place-items-center rounded-full bg-(--marigold) text-(--ink) shadow"
              >
                <Sun className="size-4" />
              </motion.span>
            </div>
          </div>
        </div>
        <div className="mx-auto hidden h-full max-w-7xl px-6 pt-24 pb-12 lg:block">
          <div className="pointer-events-auto sticky top-32 w-36 rounded-2xl border border-(--rule) bg-(--paper) px-4 py-5 shadow-[var(--shadow)]">
            <div className="relative h-[min(52vh,26rem)]">
              {/* Marks are 44px rows spread top to bottom, so their centres run from 22px to 100% - 22px. */}
              <span aria-hidden="true" className="absolute top-[22px] bottom-[22px] left-2 w-0.5 bg-(--rule)" />
              <motion.span
                aria-hidden="true"
                style={{ top: reduce ? railTop(active / LAST) : sunTop }}
                className="absolute left-[9px] z-10 grid size-8 -translate-1/2 place-items-center rounded-full bg-(--marigold) text-(--ink) shadow-md"
              >
                <Sun className="size-4.5" />
              </motion.span>
              <ol className="flex h-full flex-col justify-between">
                {BEATS.map((b, i) => (
                  <li key={b.k}>
                    <a
                      href={`#at-${b.k}`}
                      aria-current={i === active ? 'step' : undefined}
                      className={`flex min-h-11 items-center rounded-lg pl-7 text-[0.9375rem] font-bold whitespace-nowrap tabular ${i === active ? 'text-(--terra-ink) underline decoration-2 underline-offset-4' : 'text-(--ink)'}`}
                    >
                      {t(`landing.day.${b.k}.time`)}
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </nav>
      {BEATS.map((b) => (
        <BeatBlock key={b.k} b={b} />
      ))}
    </div>
  );
}
