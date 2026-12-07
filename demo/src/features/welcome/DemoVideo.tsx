import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowDown, Languages, MousePointer2, Pause, Play, RotateCcw, Volume2, VolumeX, Hand } from 'lucide-react';
import { useTour } from '../tour/Tour';
import { DemoBadge } from '../../components/layout/DemoBadge';
import { cleanRate, rankedWards, totalsFor, wardsByCleanliness } from '../../lib/metrics';
import { RAG_FILL, ragForClean } from '../../lib/rag';

// A drawn walkthrough, not a video file: 8 scenes inside a device frame. A pointer scrolls the mock page and taps
// what is being explained. Each scene is a list of beats [start ms, element id (data-v), tap?]. About 84 seconds.
const SCENES = [
  { k: 'ask', beats: [[500, 'ask'], [4500, 'ans', 1]] },
  { k: 'overview', beats: [[500, 'brief'], [3200, 'k1'], [6000, 'bars']] },
  { k: 'proof', beats: [[500, 'k1', 1], [4000, 'rec'], [6500, 'row1', 1]] },
  { k: 'check', beats: [[500, 'photo'], [3000, 'stamp', 1], [6000, 'ai', 1]] },
  { k: 'si', beats: [[500, 'ai'], [3000, 'si'], [5500, 'notc', 1]] },
  { k: 'fix', beats: [[500, 'row'], [2500, 'ar', 1], [5000, 'after', 1], [7000, 'taken']] },
  { k: 'rank', beats: [[500, 'rh'], [3000, 'r1', 1], [6000, 'r5']] },
  { k: 'end', beats: [[500, 'h1'], [3000, 'h3'], [5200, 'tour', 1], [7000, 'book', 1]] },
] as const;
const DUR = 10500; // silent scene length
const MIN = 8000; // with sound: least time a scene stays, so its beats finish
const MAX = 25000; // with sound: give up waiting for a voice that never ends
const TICK = 100;

const photo = (name: string) => `${import.meta.env.BASE_URL}demo-photos/${name}.svg`;
// Figures come from the generated demo data, so they match the dashboard pages.
const TOTALS = totalsFor();
const CLEAN_PCT = Math.round(cleanRate(TOTALS));
const RANKED = rankedWards().map((w) => ({ n: w.n, v: Math.round(w.score) }));
const BY_CLEAN = wardsByCleanliness().filter((r) => r.totals.siReviewed > 0);
// Cleaned rates: best two wards, then the weakest one.
const SPREAD = [BY_CLEAN[BY_CLEAN.length - 1], BY_CLEAN[BY_CLEAN.length - 2], BY_CLEAN[0]].map((r) => ({ n: r.ward.n, v: Math.round(r.rate) }));
const BEATS = [3, 1, 5];
const LEAST_CLEAN = BY_CLEAN.slice(0, 3).map((r) => r.ward.n);

const card = 'rounded-card bg-card p-3 text-xs shadow';
const chip = 'rounded-full px-2.5 py-1 text-xs font-semibold';

/** The mock page for one scene. `bi` is the current beat; things that appear after a beat fade in. */
function Mock({ scene, bi }: { scene: string; bi: number }) {
  const { t } = useTranslation();
  const v = (n: number, delay = 900) => ({
    className: `transition-opacity duration-500 ${bi >= n ? 'opacity-100' : 'opacity-0'}`,
    style: { transitionDelay: bi >= n ? `${delay}ms` : '0ms' },
  });
  const ward = (n: number) => `${t('video.m.ward')} ${n}`;
  const kpi = (id: string, big: string | number, label: string) => (
    <div data-v={id} className={`${card} min-w-0 flex-1 text-center`}>
      <p className="text-lg font-bold text-navy sm:text-2xl">{big}</p>
      <p className="text-xs break-words sm:text-sm">{label}</p>
    </div>
  );
  const bars = SPREAD.map((w) => (
    <div key={w.n} className="flex items-center gap-2">
      <span className="w-14 font-semibold text-navy">{ward(w.n)}</span>
      <span className="h-2 flex-1 rounded bg-track">
        <span className={`block h-2 rounded ${RAG_FILL[ragForClean(w.v)]}`} style={{ width: `${w.v}%` }} />
      </span>
      <span className="w-9 text-right font-bold text-navy">{w.v}%</span>
    </div>
  ));
  switch (scene) {
    case 'ask':
      return (
        <>
          <div data-v="ask" className={`${card} border-l-4 border-teal`}>
            <p className="font-semibold tracking-widest text-teal-ink uppercase">{t('welcome.asks')}</p>
            <p className="mt-1 text-base font-bold text-navy">{t('video.m.ask')}</p>
          </div>
          <div data-v="ans" {...v(1)} className={`${card} space-y-2 ${v(1).className}`}>
            <p className="font-semibold tracking-widest text-teal-ink uppercase">{t('welcome.shows')}</p>
            {bars}
          </div>
        </>
      );
    case 'overview':
      return (
        <>
          <p data-v="brief" className="rounded-card bg-teal-wash p-3 text-sm font-semibold text-teal-ink">{t('video.m.brief', { pct: CLEAN_PCT })}</p>
          <div className="flex gap-2">
            {kpi('k1', `${CLEAN_PCT}%`, t('video.m.cleaned'))}
            {kpi('k2', TOTALS.siReviewed, t('video.m.checked'))}
            {kpi('k3', RANKED.length, t('video.m.wards'))}
          </div>
          <div data-v="bars" className={`${card} space-y-2`}>{bars}</div>
          <div className={`${card} h-16`} />
        </>
      );
    case 'proof':
      return (
        <>
          {kpi('k1', `${CLEAN_PCT}%`, t('video.m.cleaned'))}
          <div data-v="rec" {...v(1, 0)} className={`${card} space-y-2 ${v(1).className}`}>
            {RANKED.slice(0, 3).map((w, n) => (
              <div key={w.n} data-v={`row${n + 1}`} className="flex items-center gap-2 rounded-lg bg-hero px-2 py-2">
                <span className="font-semibold text-navy">{ward(w.n)} · {t('video.m.beat', { n: BEATS[n] })}</span>
                <span className={`${chip} ml-auto bg-teal-wash text-teal-ink`}>{t('status.cleaned')}</span>
              </div>
            ))}
          </div>
        </>
      );
    case 'check':
      return (
        <>
          <img data-v="photo" src={photo('sweeping-not-cleaned')} alt="" className="aspect-video w-full rounded-card object-cover shadow" />
          <p data-v="stamp" className="rounded-lg bg-navy px-3 py-2 font-semibold text-white">{t('video.m.stamp')}</p>
          <p data-v="ai" className={`${chip} block w-fit bg-amber-wash text-amber-ink`}>{t('video.m.ai')}</p>
          <div className={`${card} h-14`} />
        </>
      );
    case 'si':
      return (
        <>
          <img src={photo('litter_bins-not-cleaned')} alt="" className="h-24 w-full rounded-card object-cover shadow" />
          <p data-v="ai" className={`${chip} block w-fit bg-amber-wash text-amber-ink`}>{t('video.m.ai')}</p>
          <p data-v="si" className="text-sm font-semibold text-navy">{t('video.m.si')}</p>
          <div className="flex gap-2">
            <span data-v="clean" className={`${chip} bg-card shadow`}>{t('status.cleaned')}</span>
            <span data-v="notc" className={`${chip} bg-rose-wash text-rose-ink`}>{t('status.not_cleaned')}</span>
          </div>
          <p data-v="official" {...v(2, 1000)} className={`${card} font-semibold text-navy ${v(2).className}`}>{t('video.m.official')}</p>
        </>
      );
    case 'fix':
      return (
        <>
          <div data-v="row" className={`${card} flex items-center gap-2`}>
            <span className="font-semibold text-navy">{ward(LEAST_CLEAN[0])} · {t('video.m.beat', { n: BEATS[0] })}</span>
            <span className={`${chip} ml-auto bg-rose-wash text-rose-ink`}>{t('status.not_cleaned')}</span>
          </div>
          <div className="flex items-center gap-2">
            <span data-v="ar" className={`${chip} bg-navy text-white`}>{t('video.m.markAr')}</span>
            <span {...v(1)} className={`${chip} bg-act text-white ${v(1).className}`}>{t('status.action_required')}</span>
          </div>
          <p className="pt-1 text-sm font-semibold text-navy">{t('video.m.iec')}</p>
          <div className="grid grid-cols-2 gap-2 text-center font-semibold text-navy">
            <figure>
              <img src={photo('sweeping-not-cleaned')} alt="" className="aspect-video w-full rounded-lg object-cover shadow" />
              <figcaption className="mt-1">{t('video.m.before')}</figcaption>
            </figure>
            <figure data-v="after" {...v(2, 600)}>
              <img src={photo('sweeping-clean')} alt="" className="aspect-video w-full rounded-lg object-cover shadow" />
              <figcaption className="mt-1">{t('video.m.after')}</figcaption>
            </figure>
          </div>
          <p data-v="taken" {...v(3)} className={`${chip} block w-fit bg-teal-wash text-teal-ink ${v(3).className}`}>{t('status.action_taken')}</p>
        </>
      );
    case 'rank':
      return (
        <>
          <p data-v="rh" className="font-semibold tracking-widest text-teal-ink uppercase">{t('video.m.rank')} · {t('video.m.score')}</p>
          {RANKED.slice(0, 5).map((w, n) => (
            <div key={w.n} data-v={`r${n + 1}`} className={`${card} flex items-center gap-2 py-2`}>
              <span className="grid size-5 place-items-center rounded-full bg-teal-wash font-bold text-teal-ink">{n + 1}</span>
              <span className="font-semibold text-navy">{ward(w.n)}</span>
              <span className="ml-auto font-bold text-navy">{w.v}</span>
            </div>
          ))}
        </>
      );
    default:
      return (
        <>
          <div className={`${card} space-y-3 text-sm font-semibold text-navy`}>
            <p data-v="h1" className="flex items-center gap-2"><ArrowDown aria-hidden="true" className="size-4 text-teal-ink" />{t('video.m.h1')}</p>
            <p data-v="h2" className="flex items-center gap-2"><Hand aria-hidden="true" className="size-4 text-teal-ink" />{t('video.m.h2')}</p>
            <p data-v="h3" className="flex items-center gap-2"><Languages aria-hidden="true" className="size-4 text-teal-ink" />{t('video.m.h3')}</p>
          </div>
          <p data-v="tour" className="rounded-full bg-navy px-4 py-2 text-center text-sm font-semibold text-white">{t('video.m.tour')}</p>
          <p data-v="book" className="rounded-full border border-navy px-4 py-2 text-center text-sm font-semibold text-navy">{t('video.m.book')}</p>
        </>
      );
  }
}

export function DemoVideo() {
  const { t, i18n } = useTranslation();
  const { active: tourOn } = useTour();
  const lang = i18n.language.startsWith('hi') ? 'hi-IN' : 'en-IN';
  const [reduced] = useState(() => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const [i, setI] = useState(0);
  const [lt, setLt] = useState(0); // ms into this scene
  const [spoken, setSpoken] = useState(false);
  const [playing, setPlaying] = useState(!reduced);
  const [done, setDone] = useState(false);
  const [sound, setSound] = useState(false);
  const [pos, setPos] = useState({ x: 0, y: 0, s: 0 });
  const screenRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);

  const scene = SCENES[i];
  const go = (n: number) => {
    setI(n);
    setLt(0);
    setSpoken(false);
    setDone(false);
  };
  // Reduced motion shows each scene at its end state.
  const bi = scene.beats.reduce((a, b, n) => (b[0] <= (reduced ? DUR : lt) ? n : a), 0);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => setLt((m) => m + TICK), TICK);
    return () => window.clearInterval(id);
  }, [playing]);

  useEffect(() => {
    if (!playing || !(sound ? (spoken && lt >= MIN) || lt >= MAX : lt >= DUR)) return;
    if (i < SCENES.length - 1) go(i + 1);
    else {
      setDone(true);
      setPlaying(false);
    }
  }, [lt, spoken, playing, sound, i]);

  // The tour takes over the screen, so the video stops (and its voice, via the speech effect below).
  useEffect(() => {
    if (tourOn) setPlaying(false);
  }, [tourOn]);

  // Narration: recorded voice files (public/narration/{en,hi}/1-8.mp3). Cleanup stops it on pause, scene jump, language change and unmount.
  useEffect(() => {
    if (!sound || !playing) return;
    const a = new Audio(`${import.meta.env.BASE_URL}narration/${lang === 'hi-IN' ? 'hi' : 'en'}/${i + 1}.mp3`);
    let live = true;
    a.onended = a.onerror = () => live && setSpoken(true);
    setSpoken(false);
    a.play().catch(() => live && setSpoken(true));
    return () => {
      live = false;
      a.pause();
    };
  }, [sound, playing, i, lang]);

  // Aim the pointer at the beat's element and scroll the mock page to centre it.
  useLayoutEffect(() => {
    const page = pageRef.current;
    const scr = screenRef.current;
    const [, id, tap] = scene.beats[bi];
    const el = page?.querySelector<HTMLElement>(`[data-v="${id}"]`);
    if (!page || !scr || !el) return;
    const cy = el.offsetTop + el.offsetHeight / 2;
    const s = Math.max(0, Math.min(cy - scr.clientHeight / 2, page.offsetHeight - scr.clientHeight));
    setPos({ x: Math.min(el.offsetLeft + el.offsetWidth * 0.75, scr.clientWidth - 24), y: cy - s, s });
    if (!tap) return;
    el.classList.add('vid-hl');
    return () => el.classList.remove('vid-hl');
  }, [i, bi, lang]);

  const toggle = () => {
    if (done) go(0);
    setPlaying(done || !playing);
  };
  const toggleSound = () => {
    if (!sound) {
      if (done) go(0);
      setPlaying(true);
    }
    setSound(!sound);
  };
  const round = 'grid size-11 shrink-0 place-items-center rounded-full bg-white text-navy hover:bg-hero focus-visible:outline-white';

  return (
    <section aria-label={t('video.label')} className="overflow-hidden rounded-card border border-line bg-hero">
      <div className="relative p-4 pt-12 sm:p-8 sm:pt-12">
        <span className="absolute top-3 left-3">
          <DemoBadge />
        </span>
        <div className="mx-auto w-full max-w-[16rem] sm:max-w-2xl">
          <div
            ref={screenRef}
            aria-hidden="true"
            className="relative h-[26rem] overflow-hidden rounded-[1.75rem] border-[10px] border-navy bg-hero sm:h-[22rem] sm:rounded-lg sm:border-[6px] sm:border-t-[20px]"
          >
            <div
              ref={pageRef}
              key={scene.k}
              className="absolute inset-x-0 top-0 space-y-2 p-3 text-navy transition-transform duration-1000 ease-in-out"
              style={{ transform: `translateY(${-pos.s}px)` }}
            >
              <Mock scene={scene.k} bi={bi} />
            </div>
            {!reduced && (
              <>
                <MousePointer2
                  className="pointer-events-none absolute top-0 left-0 size-6 fill-navy text-white drop-shadow transition-transform duration-1000 ease-in-out"
                  style={{ transform: `translate(${pos.x}px,${pos.y}px)` }}
                />
                {scene.beats[bi][2] === 1 && <span key={`${i}-${bi}`} className="vid-tap" style={{ left: pos.x, top: pos.y }} />}
              </>
            )}
          </div>
          <div className="mx-auto hidden h-2.5 w-[104%] -translate-x-[2%] rounded-b-xl bg-navy sm:block" />
        </div>
      </div>
      <div className="bg-navy px-4 py-4 text-white sm:px-8">
        <p aria-live="polite" className="min-h-24 text-base font-semibold sm:min-h-16 sm:text-xl">
          <span key={scene.k} className="vid-in block">
            {t(`video.say.${scene.k}`)}
          </span>
        </p>
        <div className="mt-3 flex items-center gap-3">
          <button
            type="button"
            onClick={toggle}
            aria-label={done ? t('video.replay') : playing ? t('video.pause') : t('video.play')}
            className={round}
          >
            {done ? <RotateCcw aria-hidden="true" className="size-5" /> : playing ? <Pause aria-hidden="true" className="size-5" /> : <Play aria-hidden="true" className="size-5" />}
          </button>
          <div className="flex flex-1 gap-1">
            {SCENES.map((s, n) => (
              <button
                key={s.k}
                type="button"
                onClick={() => go(n)}
                aria-label={t('video.goto', { i: n + 1 })}
                aria-current={n === i}
                className="group h-6 flex-1 focus-visible:outline-white"
              >
                <span className="block h-1.5 overflow-hidden rounded bg-white/25 group-hover:bg-white/40">
                  <span
                    className="block h-full bg-teal"
                    style={{ width: `${n < i || (done && n === i) ? 100 : n === i ? Math.min(100, (lt / DUR) * 100) : 0}%` }}
                  />
                </span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={toggleSound}
            aria-pressed={sound}
            aria-label={t('video.sound')}
            className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-white px-3 text-sm font-semibold text-navy hover:bg-hero focus-visible:outline-white aria-pressed:bg-teal-wash aria-pressed:ring-2 aria-pressed:ring-teal"
          >
            {sound ? <Volume2 aria-hidden="true" className="size-5" /> : <VolumeX aria-hidden="true" className="size-5" />}
            <span className="hidden sm:inline">{t('video.sound')}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
