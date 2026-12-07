import { useLayoutEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, animate, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, X, type LucideIcon } from 'lucide-react';
import { FlowScene } from './FlowScene';

export type View = { list: Info[]; i: number; from: HTMLElement };
export type Info = { title: string; body: string; Icon: LucideIcon; tint: string; scene?: string };

const RADIUS = 24; // rounded-3xl
// FLIP: transform that makes the window (origin top left) cover the card it came from; radius kept round while scaled.
function toCard(d: HTMLElement, card: HTMLElement) {
  const a = card.getBoundingClientRect();
  // Measure the window at rest, even mid-animation.
  const was = d.style.transform;
  d.style.transform = 'none';
  const b = d.getBoundingClientRect();
  d.style.transform = was;
  const sx = a.width / b.width;
  const sy = a.height / b.height;
  return { x: a.left - b.left, y: a.top - b.top, scaleX: sx, scaleY: sy, borderRadius: `${RADIUS / sx}px / ${RADIUS / sy}px` };
}
const EASE = [0.2, 0.8, 0.2, 1] as const;

function CloseButton({ onClick }: { onClick: () => void }) {
  const { t } = useTranslation();
  return (
    <button type="button" onClick={onClick} aria-label={t('landing.gate.close')} className="tap absolute top-3 right-3 z-10 grid size-9 place-items-center rounded-full bg-white/20 text-white hover:bg-white/30 focus-visible:outline-white sm:top-4 sm:right-4">
      <X aria-hidden="true" className="size-5" />
    </button>
  );
}

/** Native dialog: tapping a card grows a larger version of it out of the card. Close, Esc or a tap outside shrinks it back. */
export default function CardDialog({ view, go, done }: { view: View | null; go: (i: number) => void; done: () => void }) {
  const { t } = useTranslation();
  const dlg = useRef<HTMLDialogElement>(null);
  const reduce = useReducedMotion();
  const info = view && view.list[view.i];

  useLayoutEffect(() => {
    const d = dlg.current;
    if (!view || !d || d.open) return;
    d.showModal();
    if (reduce) return;
    const f = toCard(d, view.from);
    const body = d.firstElementChild as HTMLElement;
    // Start from the card before the first paint, so the full window never blinks in.
    d.style.transform = `translate(${f.x}px, ${f.y}px) scale(${f.scaleX}, ${f.scaleY})`;
    body.style.opacity = '0';
    animate(d, { x: [f.x, 0], y: [f.y, 0], scaleX: [f.scaleX, 1], scaleY: [f.scaleY, 1], borderRadius: [f.borderRadius, `${RADIUS}px / ${RADIUS}px`] }, { duration: 0.42, ease: EASE });
    animate(body, { opacity: [0, 1] }, { duration: 0.22, delay: 0.16 });
  }, [view, reduce]);

  const close = () => {
    const d = dlg.current;
    if (!d || !view) return;
    if (reduce) return d.close();
    d.classList.add('closing');
    animate(d.firstElementChild!, { opacity: 0 }, { duration: 0.12 });
    animate(d, toCard(d, view.from), { duration: 0.3, ease: [0.4, 0, 0.2, 1] }).then(() => d.close());
  };

  return (
    <dialog
      ref={dlg}
      aria-labelledby="card-title"
      onClick={(e) => e.target === e.currentTarget && close()}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClose={() => {
        dlg.current?.classList.remove('closing');
        view?.from.focus();
        done();
      }}
      style={{ transformOrigin: '0 0' }}
      className={`card-dlg m-auto max-h-[calc(100dvh-1.5rem)] overflow-x-hidden overflow-y-auto rounded-3xl border-0 bg-card p-0 text-ink shadow-2xl backdrop:bg-navy/45 backdrop:backdrop-blur-[2px] ${info?.scene ? 'w-[min(36rem,calc(100%-1.5rem))]' : 'w-[min(30rem,calc(100%-2rem))]'}`}
    >
      {view && info && (
        <div className="relative">
          {/* Outside the faded part, so focus on it survives Back and Next. */}
          <CloseButton onClick={close} />
          {/* Back and Next swap the content with a short fade; the window itself stays put. */}
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={view.i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.18 }}>
              {info.scene ? (
                <>
                  {/* Scene header: the step's gradient frames its short drawn scene. */}
                  <div className={`relative p-3 sm:p-4 ${info.tint}`}>
                    <div className="mb-3 flex items-center pr-12 text-white">
                      <span aria-hidden="true" className="grid size-10 place-items-center rounded-xl bg-white/25 ring-1 ring-white/40">
                        <info.Icon className="size-5" />
                      </span>
                    </div>
                    <FlowScene k={info.scene} />
                  </div>
                  <h2 id="card-title" className="px-6 pt-5 text-2xl leading-tight font-extrabold sm:px-8 sm:text-3xl">
                    {info.title}
                  </h2>
                  <p className="px-6 pt-2 text-base leading-relaxed text-navy sm:px-8 sm:text-lg">{info.body}</p>
                </>
              ) : (
                <>
                  {/* Coloured header: the card's own gradient, big icon, title in white. */}
                  <div className={`relative overflow-hidden px-6 pt-8 pb-7 text-white sm:px-8 ${info.tint}`}>
                    <info.Icon aria-hidden="true" className="absolute -top-6 -right-6 size-40 -rotate-12 text-white/15" />
                    <span aria-hidden="true" className="grid size-14 place-items-center rounded-2xl bg-white/25 ring-1 ring-white/40">
                      <info.Icon className="size-7" />
                    </span>
                    <h2 id="card-title" className="relative mt-4 pr-8 text-2xl text-white leading-tight font-extrabold sm:text-3xl">
                      {info.title}
                    </h2>
                  </div>
                  <p className="px-6 pt-6 text-lg leading-relaxed text-navy sm:px-8 sm:pt-7">{info.body}</p>
                </>
              )}
            </motion.div>
          </AnimatePresence>
          <div className="flex items-center gap-3 px-6 pt-5 pb-6 sm:px-8">
            <button type="button" disabled={view.i === 0} onClick={() => go(view.i - 1)} className="inline-flex h-11 items-center gap-1.5 rounded-full border border-line px-4 font-semibold text-navy hover:bg-hero disabled:opacity-40 disabled:hover:bg-transparent">
              <ArrowLeft aria-hidden="true" className="size-4" />
              {t('landing.card.back')}
            </button>
            <span className="flex-1 text-center text-sm font-semibold text-muted" aria-live="polite">
              {t('landing.card.count', { n: view.i + 1, total: view.list.length })}
            </span>
            <button type="button" disabled={view.i === view.list.length - 1} onClick={() => go(view.i + 1)} className={`inline-flex h-11 items-center gap-1.5 rounded-full px-5 font-semibold text-white shadow-md disabled:opacity-40 ${info.tint}`}>
              {t('landing.card.next')}
              <ArrowRight aria-hidden="true" className="size-4" />
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
