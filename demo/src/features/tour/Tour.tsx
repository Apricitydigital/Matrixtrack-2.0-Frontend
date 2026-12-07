import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, CalendarCheck, MessageCircleQuestion, X } from 'lucide-react';
import { TOUR_STEPS, type TourStep } from './steps';
import { canOpen } from '../../lib/access';
import { useAuth } from '../../lib/auth';
import { loadCityData } from '../auth/RequireLogin';

interface TourApi {
  active: boolean;
  start: () => void;
}
const Ctx = createContext<TourApi>({ active: false, start: () => {} });
export const useTour = () => useContext(Ctx);

/** Tour case id lives in summary.json; loaded lazily so the Welcome screen stays light. */
async function tourCaseId(): Promise<string> {
  await loadCityData();
  const { summary } = await import('../../data');
  return summary.tourInspectionId;
}

const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function TourProvider({ children }: { children: ReactNode }) {
  const [step, setStep] = useState<number | null>(null);
  const [caseId, setCaseId] = useState<string | null>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  // Steps on pages the role cannot open are left out (a viewer gets the opening, cleanliness and the end).
  const steps = useMemo(
    () => TOUR_STEPS.filter((s) => !s.route || (!!user && caseId !== null && canOpen(user.role, s.route(caseId), ''))),
    [user, caseId],
  );

  const start = useCallback(() => {
    if (!user) return; // the tour needs the demo data, so it runs only when logged in
    tourCaseId().then((id) => {
      setCaseId(id);
      setStep(0);
    });
  }, [user]);

  // "Take the 2-minute tour" links add ?tour=1.
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    if (p.get('tour') === '1' && user) {
      p.delete('tour');
      navigate({ pathname: location.pathname, search: p.toString() }, { replace: true });
      start();
    }
  }, [location.search, location.pathname, navigate, start, user]);

  // Open the step's page.
  useEffect(() => {
    if (step === null || caseId === null) return; // a viewer's caseId is '' (no case sent)
    const route = steps[step].route?.(caseId);
    if (route && location.pathname !== route) navigate(route);
  }, [step, steps, caseId, location.pathname, navigate]);

  // Highlight the step's element once it exists.
  useEffect(() => {
    if (step === null) return;
    const target = steps[step].target;
    if (!target) return;
    let tries = 0;
    const timer = window.setInterval(() => {
      const el = document.getElementById(target);
      if (el || ++tries > 60) {
        window.clearInterval(timer);
        if (!el) return;
        el.scrollIntoView({ block: 'start', behavior: reduceMotion() ? 'auto' : 'smooth' });
      }
    }, 80);
    return () => window.clearInterval(timer);
  }, [step, steps, location.pathname]);

  const api = useMemo(() => ({ active: step !== null, start }), [step, start]);
  return (
    <Ctx.Provider value={api}>
      {children}
      {step !== null && <TourCard steps={steps} step={step} setStep={setStep} />}
    </Ctx.Provider>
  );
}

function TourCard({ steps, step, setStep }: { steps: TourStep[]; step: number; setStep: (s: number | null) => void }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const dlgRef = useRef<HTMLDivElement>(null);
  const s = steps[step];
  const askRef = useRef<HTMLDivElement>(null);
  const r = useRect(s.target, s.end);
  const [ask, setAsk] = useState({ left: 0, top: 0, ok: false, anim: false });
  const last = step === steps.length - 1;
  const close = useCallback(() => setStep(null), [setStep]);

  useEffect(() => {
    headingRef.current?.focus();
  }, [step]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [close]);

  const hasAsk = s.key !== 'intro';

  // Put the ask card beside the spotlit panel: the side with the most free room that does not touch the tour card.
  useLayoutEffect(() => {
    const a = askRef.current;
    const d = dlgRef.current?.getBoundingClientRect();
    if (!hasAsk || !a || !d || !r) return setAsk((o) => (o.ok ? { ...o, ok: false, anim: false } : o));
    const M = 16;
    const w = a.offsetWidth;
    const h = a.offsetHeight;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cx = (x: number) => Math.max(M, Math.min(x, vw - w - M));
    const cy = (y: number) => Math.max(M, Math.min(y, vh - h - M));
    const sides = [
      { room: vh - r.bottom - M - h, left: cx(r.x), top: r.bottom + M },
      { room: r.y - M - h, left: cx(r.x), top: r.y - M - h },
      { room: r.x - M - w, left: r.x - M - w, top: cy(r.y) },
      { room: vw - r.right - M - w, left: r.right + M, top: cy(r.y) },
    ]
      .filter((c) => c.room >= 0 && c.left >= M && c.top >= M && c.left + w <= vw - M && c.top + h <= vh - M)
      .filter((c) => c.left + w < d.left || c.left > d.right || c.top + h < d.top || c.top > d.bottom)
      .sort((x, y) => y.room - x.room)[0];
    setAsk((o) => (sides ? { left: sides.left, top: sides.top, ok: true, anim: o.ok } : o.ok ? { ...o, ok: false, anim: false } : o));
  }, [r, hasAsk, s.key, i18n.language]);

  const askBody = (
    <>
      <p className="flex items-center gap-1.5 text-xs font-bold tracking-widest text-amber uppercase">
        <MessageCircleQuestion aria-hidden="true" className="size-4" />
        {t('welcome.asks')}
      </p>
      <p className="text-lg leading-snug font-bold text-white">{t(`tour.steps.${s.key}.ask`)}</p>
      <p className="text-sm text-white/90">
        <span className="font-semibold text-white">{t('welcome.shows')}:</span> {t(`tour.steps.${s.key}.here`)}
      </p>
    </>
  );

  return (
    <>
    <Spotlight r={r} />
    {hasAsk && (
      <div
        ref={askRef}
        id="tour-ask"
        style={{ left: ask.left, top: ask.top, maxWidth: `min(26rem, max(16rem, ${r?.width ?? 0}px), calc(100vw - 2rem))` }}
        className={`pointer-events-none fixed z-[35] w-max space-y-2 rounded-card border-2 border-amber bg-navy p-4 shadow-[0_16px_48px_rgba(31,58,77,0.45)] ${ask.ok ? '' : 'invisible'} ${ask.anim ? 'transition-[left,top] duration-300 motion-reduce:transition-none' : ''}`}
      >
        {askBody}
      </div>
    )}
    <div
      ref={dlgRef}
      role="dialog"
      aria-modal="false"
      aria-labelledby="tour-title"
      aria-describedby={ask.ok ? 'tour-ask' : undefined}
      className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-md origin-bottom animate-scale-in rounded-card border border-navy/20 bg-card p-4 shadow-[0_12px_40px_rgba(31,58,77,0.25)] sm:inset-x-auto sm:right-6 sm:bottom-6 sm:p-5"
    >
      {hasAsk && !ask.ok && <div className="mb-3 space-y-1 rounded-lg bg-navy px-3 py-2.5">{askBody}</div>}
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold tracking-widest text-teal-ink uppercase">
            {t('tour.label')} · {t('tour.stepOf', { i: step + 1, n: steps.length })}
          </p>
          <h2 id="tour-title" ref={headingRef} tabIndex={-1} className="mt-1 text-lg font-bold outline-none">
            {t(`tour.steps.${s.key}.title`)}
          </h2>
        </div>
        <button
          type="button"
          onClick={close}
          aria-label={t('tour.close')}
          className="tap grid size-9 shrink-0 place-items-center rounded-full text-muted hover:bg-hero hover:text-navy"
        >
          <X aria-hidden="true" className="size-5" />
        </button>
      </div>
      <p className="mt-2 text-sm">{t(`tour.steps.${s.key}.body`)}</p>

      <div className="mt-3 flex gap-1" aria-hidden="true">
        {steps.map((_, i) => (
          <span key={i} className={`h-1 flex-1 rounded ${i <= step ? 'bg-teal' : 'bg-track'}`} />
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {step > 0 && (
          <button
            type="button"
            onClick={() => setStep(step - 1)}
            className="tap inline-flex items-center gap-1 rounded-full border border-line px-4 py-2 text-sm font-semibold text-navy hover:bg-hero"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            {t('tour.back')}
          </button>
        )}
        {last ? (
          <>
            <button
              type="button"
              onClick={() => {
                close();
                navigate('/book');
              }}
              className="tap inline-flex items-center gap-1.5 rounded-full bg-navy px-4 py-2 text-sm font-semibold text-white hover:bg-navy-soft"
            >
              <CalendarCheck aria-hidden="true" className="size-4" />
              {t('tour.book')}
            </button>
            <button type="button" onClick={close} className="tap rounded-full px-3 py-2 text-sm font-semibold text-teal-ink hover:underline">
              {t('tour.finish')}
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setStep(step + 1)}
            className="tap ml-auto inline-flex items-center gap-1 rounded-full bg-navy px-4 py-2 text-sm font-semibold text-white hover:bg-navy-soft"
          >
            {t('tour.next')}
            <ArrowRight aria-hidden="true" className="size-4" />
          </button>
        )}
      </div>
    </div>
    </>
  );
}

/** Rect of the highlighted element (or from its top to the bottom of `end`); polled so it follows scroll, resize and route changes. */
function useRect(target: string | null, end?: string) {
  const [r, setR] = useState<DOMRect | null>(null);
  useEffect(() => {
    const tick = () => {
      const a = target ? document.getElementById(target)?.getBoundingClientRect() : null;
      const b = end ? document.getElementById(end)?.getBoundingClientRect() : null;
      const n = a ? (b ? new DOMRect(a.x, a.y, a.width, b.bottom + 16 - a.y) : a) : null;
      setR((o) => (o && n && o.x === n.x && o.y === n.y && o.width === n.width && o.height === n.height ? o : n));
    };
    tick();
    const id = window.setInterval(tick, 100);
    return () => window.clearInterval(id);
  }, [target, end]);
  return r;
}

/** Dims and softly blurs the page except the highlighted element. */
function Spotlight({ r }: { r: DOMRect | null }) {
  const P = 8;
  const hole = r
    ? `,${r.x - P}px ${r.y - P}px,${r.x - P}px ${r.bottom + P}px,${r.right + P}px ${r.bottom + P}px,${r.right + P}px ${r.y - P}px,${r.x - P}px ${r.y - P}px`
    : '';
  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30 bg-navy/30 motion-safe:backdrop-blur-[2px]"
        style={{ clipPath: `polygon(0 0,100% 0,100% 100%,0 100%,0 0${hole})` }}
      />
      {r && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-30 rounded-card outline-[3px] outline-teal shadow-[0_0_0_10px_rgb(106_171_156/0.18)]"
          style={{ left: r.x, top: r.y, width: r.width, height: r.height }}
        />
      )}
    </>
  );
}
