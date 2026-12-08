import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { animate, useReducedMotion } from 'framer-motion';
import { RotateCcw } from 'lucide-react';
import { DemoBadge } from '../../components/layout/DemoBadge';
import { RAG_WASH } from '../../lib/rag';
import type { Rag } from '../../types';

// Six short drawn scenes for "How a report moves", all about the same bin. Each plays once on mount (fs-* keyframes
// in index.css, timed by --d). The plain style of every element is the scene's last frame, so reduced motion shows that.

const at = (d: number, more?: Record<string, string>) => ({ '--d': `${d}s`, ...more }) as CSSProperties;
const SKIN = '#c8956f';
const PIECES: [number, number, number, number, number, string][] = [
  [168, 196, 9, 5, 40, '#9C6B4E'], [192, 206, 12, 7, 120, '#C9C2B0'], [110, 210, 10, 6, 60, '#8A7A5C'], [250, 206, 11, 6, 150, '#B9A27A'],
  [180, 222, 13, 7, 20, '#6E6A62'], [236, 226, 9, 5, 80, '#9C6B4E'], [130, 228, 12, 7, 140, '#C9C2B0'], [204, 236, 10, 6, 100, '#8A7A5C'],
];

/** The street with Bin 14, drawn like public/demo-photos/litter_bins-*.svg. */
function Street({ clean, litter }: { clean?: boolean; litter?: string }) {
  return (
    <>
      <rect x={-60} width={480} height={170} fill="#D9CDB8" />
      <rect x={-60} y={170} width={480} height={100} fill="#B5AFA4" />
      {[-40, 60, 160, 260, 360].map((x) => (
        <line key={x} x1={x} y1={170} x2={x - 30} y2={270} stroke="#A39D92" strokeWidth={2} />
      ))}
      <rect x={152} y={102} width={56} height={76} rx={6} fill="#3F7F6A" />
      <rect x={146} y={92} width={68} height={14} rx={5} fill="#2F6655" />
      <rect x={170} y={116} width={20} height={6} rx={3} fill="#2F6655" />
      <text x={180} y={156} textAnchor="middle" fontSize={16} fontWeight={700} fill="#E9F2EE">14</text>
      {!clean && (
        <g className={litter} style={at(1.8)}>
          <path d="M148 95 q14 -22 32 -6 q16 -18 32 6 z" fill="#6A6458" />
          <ellipse cx={128} cy={184} rx={15} ry={12} fill="#5F6B52" />
          <ellipse cx={146} cy={194} rx={15} ry={12} fill="#4E5A60" />
          <ellipse cx={230} cy={186} rx={15} ry={12} fill="#5F6B52" />
          <ellipse cx={214} cy={198} rx={15} ry={12} fill="#4E5A60" />
          {PIECES.map(([x, y, w, h, r, c]) => (
            <rect key={x + y} x={x} y={y} width={w} height={h} rx={2} fill={c} transform={`rotate(${r} ${x} ${y})`} />
          ))}
        </g>
      )}
    </>
  );
}

/** A photo of the bin: the same street, cropped into a frame. */
function Snap({ x, y, w, h, clean, children }: { x: number; y: number; w: number; h: number; clean?: boolean; children?: ReactNode }) {
  return (
    <>
      <svg x={x} y={y} width={w} height={h} viewBox="0 0 360 270" preserveAspectRatio="xMidYMid slice">
        <Street clean={clean} />
        {children}
      </svg>
      <rect x={x} y={y} width={w} height={h} fill="none" className="stroke-line" />
    </>
  );
}

/** A faceless figure in uniform, feet at 0,0, facing right. The phone goes up at `raise` seconds. */
function Person({ shirt, cap, raise }: { shirt: string; cap: string; raise: number }) {
  return (
    <>
      <rect x={-13} y={-44} width={10} height={44} rx={4} fill="#2c4d63" />
      <rect x={3} y={-44} width={10} height={44} rx={4} fill="#2c4d63" />
      <rect x={-17} y={-94} width={34} height={54} rx={12} fill={shirt} />
      <circle cy={-106} r={12} fill={SKIN} />
      <path d="M-12 -108 a12 12 0 0 1 24 0 z" fill={cap} />
      <rect x={4} y={-110} width={16} height={4} rx={2} fill={cap} />
      <g className="fs-out" style={at(raise)}>
        <line x1={12} y1={-86} x2={16} y2={-52} stroke={shirt} strokeWidth={9} strokeLinecap="round" />
      </g>
      <g className="fs-in" style={at(raise)}>
        <line x1={12} y1={-86} x2={30} y2={-104} stroke={shirt} strokeWidth={9} strokeLinecap="round" />
        <rect x={26} y={-124} width={13} height={22} rx={3} className="fill-navy" />
      </g>
    </>
  );
}

/** Walks in from the side over the first 1.4 s. */
function Walker({ x, flip, children }: { x: number; flip?: boolean; children: ReactNode }) {
  return (
    <g transform={`translate(${x} 252)${flip ? ' scale(-1 1)' : ''}`}>
      <g className="fs-walk" style={at(0.2)}>
        <g className="fs-bob" style={at(0.2)}>{children}</g>
      </g>
    </g>
  );
}

/** Camera flash at the phone plus a white flash over the whole scene. */
function Flash({ x, y, d }: { x: number; y: number; d: number }) {
  return (
    <>
      <circle cx={x} cy={y} r={28} fill="#fff" className="fs-flash" style={at(d)} />
      <rect width={360} height={270} fill="#fff" fillOpacity={0.85} className="fs-flash" style={at(d + 0.05)} />
    </>
  );
}

function Pill({ x, y, w, cls, txt, size = 14, children }: { x: number; y: number; w: number; cls: string; txt: string; size?: number; children: ReactNode }) {
  return (
    <>
      <rect x={x} y={y} width={w} height={28} rx={14} className={cls} />
      <text x={x + w / 2} y={y + 19} textAnchor="middle" fontSize={size} fontWeight={700} className={txt}>{children}</text>
    </>
  );
}

/** A tap: ripple ring at x,y. */
const Tap = ({ x, y, d }: { x: number; y: number; d: number }) => <circle cx={x} cy={y} r={16} className="fs-tapdot fill-teal" fillOpacity={0.55} style={at(d)} />;

const Sparkle = ({ x, y, d }: { x: number; y: number; d: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M0 -11 L3 -3 L11 0 L3 3 L0 11 L-3 3 L-11 0 L-3 -3 Z" fill="#fff" className="fs-spark stroke-teal" strokeWidth={1.5} style={at(d)} />
  </g>
);

/** Counts from `from` to `to` starting at `d` seconds; shows `to` at once with reduced motion. */
function Count({ from, to, d }: { from: number; to: number; d: number }) {
  const reduce = useReducedMotion();
  const [n, setN] = useState(reduce ? to : from);
  useEffect(() => {
    if (reduce) return setN(to);
    const c = animate(from, to, { duration: 1.4, delay: d, ease: 'easeOut', onUpdate: (v) => setN(Math.round(v)) });
    return () => c.stop();
  }, [reduce, from, to, d]);
  return <>{n}</>;
}

const SCENES: Record<string, (t: TFunction) => ReactNode> = {
  daroga: (t) => (
    <>
      <g transform="translate(-50 0)">
        <Street />
      </g>
      <Walker x={44}>
        <Person shirt="#2e6e61" cap="#1f3a4d" raise={1.6} />
      </Walker>
      <Flash x={76} y={139} d={2} />
      <g className="fs-rise" style={at(2.5)}>
        <rect x={200} y={10} width={150} height={252} rx={20} className="fill-navy" />
        <rect x={208} y={22} width={134} height={232} rx={13} fill="#fff" />
        <Snap x={216} y={34} w={118} h={88} />
        <text x={216} y={148} fontSize={18} fontWeight={800} className="fill-navy fs-in" style={at(3.1)}>{t('landing.scene.time')}</text>
        <g className="fs-in" style={at(3.5)}>
          <path d="M224 160 a7 7 0 0 1 7 7 c0 5 -7 12 -7 12 s-7 -7 -7 -12 a7 7 0 0 1 7 -7 z" className="fill-act" />
          <circle cx={224} cy={167} r={2.5} fill="#fff" />
          <text x={236} y={172} fontSize={15} fontWeight={700} className="fill-navy">{t('landing.scene.ward')}</text>
          <text x={236} y={192} fontSize={15} fontWeight={600} className="fill-ink">{t('landing.scene.beat')}</text>
        </g>
        <rect x={216} y={208} width={110} height={8} rx={4} className="fill-track" />
        <rect x={216} y={224} width={72} height={8} rx={4} className="fill-track" />
      </g>
    </>
  ),
  ai: (t) => (
    <>
      <rect width={360} height={270} className="fill-hero" />
      <rect x={28} y={10} width={304} height={196} rx={14} className="fill-navy" />
      <Snap x={38} y={20} w={284} h={176}>
        <g className="fs-scan" style={at(0.6)}>
          <rect x={-10} y={-34} width={380} height={34} className="fill-teal" fillOpacity={0.25} />
          <rect x={-10} y={-4} width={380} height={5} className="fill-teal" />
        </g>
        {[[136, 62, 88, 38, 2], [104, 166, 60, 42, 2.2], [198, 168, 64, 42, 2.4]].map(([x, y, w, h, d]) => (
          <rect key={x} x={x} y={y} width={w} height={h} rx={5} className="fs-pop fill-watch stroke-watch" fillOpacity={0.15} strokeWidth={4} style={at(d)} />
        ))}
      </Snap>
      <g className="fs-in" style={at(2.8)}>
        <rect x={28} y={216} width={40} height={30} rx={9} className="fill-ai" />
        <text x={48} y={236} textAnchor="middle" fontSize={15} fontWeight={800} fill="#fff">AI</text>
        <rect x={76} y={216} width={256} height={30} rx={15} className="fill-rose-wash stroke-rose" />
        <text x={204} y={236} textAnchor="middle" fontSize={15} fontWeight={700} className="fill-rose-ink">{t('landing.scene.aiChip')}</text>
        <rect x={86} y={219} width={236} height={24} className="fs-type fill-rose-wash" style={at(3)} />
      </g>
      <text x={180} y={264} textAnchor="middle" fontSize={14} fontWeight={600} className="fill-muted fs-in" style={at(4.2)}>{t('landing.scene.aiNote')}</text>
    </>
  ),
  si: (t) => (
    <>
      <rect width={360} height={270} className="fill-hero" />
      <rect x={44} y={4} width={196} height={262} rx={24} className="fill-navy" />
      <rect x={52} y={16} width={180} height={240} rx={16} fill="#fff" />
      <Snap x={60} y={26} w={164} h={100} />
      <Pill x={60} y={134} w={164} cls="fill-rose-wash" txt="fill-rose-ink">{t('landing.scene.aiShort')}</Pill>
      <rect x={60} y={172} width={164} height={32} rx={10} fill="#fff" className="stroke-quiet" strokeWidth={1.5} />
      <text x={142} y={193} textAnchor="middle" fontSize={15} fontWeight={700} className="fill-navy">{t('status.cleaned')}</text>
      <rect x={60} y={212} width={164} height={32} rx={10} className="fill-rose-wash stroke-rose" strokeWidth={1.5} />
      <text x={142} y={233} textAnchor="middle" fontSize={15} fontWeight={700} className="fill-rose-ink">{t('status.not_cleaned')}</text>
      <g className="fs-fade" style={at(2.4)}>
        <rect x={60} y={212} width={164} height={32} rx={10} className="fill-act" />
        <text x={142} y={233} textAnchor="middle" fontSize={15} fontWeight={700} fill="#fff">{t('status.not_cleaned')}</text>
      </g>
      <Tap x={164} y={228} d={2.3} />
      <g className="fs-out" style={at(3)}>
        <g transform="translate(170 236)">
          <g className="fs-move" style={at(1.5, { '--x': '60px', '--y': '80px' })}>
            <rect x={-10} y={-4} width={20} height={74} rx={10} fill={SKIN} transform="rotate(-28)" />
            <rect x={-6} y={-1} width={12} height={12} rx={5} fill="#e2b89a" transform="rotate(-28)" />
          </g>
        </g>
      </g>
      <g transform="translate(276 104) rotate(-8)">
        <g className="fs-stamp" style={at(3.2)}>
          <rect x={-78} y={-30} width={156} height={60} rx={8} fill="#fff" fillOpacity={0.94} className="stroke-act" strokeWidth={3} />
          <text y={-7} textAnchor="middle" fontSize={14} fontWeight={700} className="fill-red-ink">{t('landing.scene.official')}</text>
          <text y={16} textAnchor="middle" fontSize={16} fontWeight={800} className="fill-red-ink">{t('status.not_cleaned')}</text>
        </g>
      </g>
    </>
  ),
  ulb: (t) => (
    <>
      <rect width={360} height={270} className="fill-hero" />
      <rect x={14} y={10} width={332} height={250} rx={16} fill="#fff" className="stroke-line" />
      <text x={30} y={40} fontSize={16} fontWeight={800} className="fill-navy">{t('landing.scene.list')}</text>
      <line x1={30} y1={54} x2={330} y2={54} className="stroke-line" />
      <g className="fs-fade" style={at(0.8)}>
        <rect x={22} y={62} width={316} height={40} rx={10} className="fill-teal-wash" />
        <rect x={22} y={68} width={4} height={28} rx={2} className="fill-teal-ink" />
      </g>
      {['r1', 'r2', 'r3'].map((r, n) => (
        <g key={r}>
          <text x={34} y={87 + n * 44} fontSize={15} fontWeight={600} className="fill-navy">{t(`landing.scene.${r}`)}</text>
          <g className={n ? undefined : 'fs-out'} style={at(2.9)}>
            <Pill x={194} y={68 + n * 44} w={138} cls="fill-rose-wash" txt="fill-rose-ink">{t('status.not_cleaned')}</Pill>
          </g>
        </g>
      ))}
      <g className="fs-pop" style={at(2.9)}>
        <Pill x={194} y={68} w={138} cls="fill-act" txt="fill-white">{t('status.action_required')}</Pill>
      </g>
      <g className="fs-press" style={at(2.3)}>
        <rect x={30} y={204} width={300} height={40} rx={20} className="fill-navy" />
        <text x={180} y={229} textAnchor="middle" fontSize={15} fontWeight={700} fill="#fff">{t('video.m.markAr')}</text>
      </g>
      <Tap x={304} y={222} d={2.3} />
      <g transform="translate(304 222)">
        <g className="fs-move" style={at(1.4, { '--x': '40px', '--y': '50px' })}>
          <path d="M0 0 L0 22 L6 16 L10 26 L14 24 L10 14 L18 14 Z" className="fill-navy" stroke="#fff" strokeWidth={1.5} strokeLinejoin="round" />
        </g>
      </g>
    </>
  ),
  iec: (t) => (
    <>
      <Street litter="fs-out" />
      <Walker x={268} flip>
        <Person shirt="#e0702c" cap="#2c4d63" raise={2.4} />
      </Walker>
      {[[160, 78, 1.85], [208, 84, 2], [124, 196, 2.15], [232, 210, 2.3]].map(([x, y, d]) => (
        <Sparkle key={x} x={x} y={y} d={d} />
      ))}
      <Flash x={236} y={139} d={2.7} />
      <g className="fs-rise" style={at(3.2)}>
        <rect x={12} y={28} width={336} height={234} rx={16} fill="#fff" className="stroke-line" />
        <Snap x={26} y={42} w={148} h={100} />
        <Snap x={186} y={42} w={148} h={100} clean />
        <text x={100} y={164} textAnchor="middle" fontSize={15} fontWeight={700} className="fill-navy">{t('video.m.before')}</text>
        <text x={260} y={164} textAnchor="middle" fontSize={15} fontWeight={700} className="fill-navy">{t('video.m.after')}</text>
        <g transform="translate(316 60)">
          <g className="fs-pop" style={at(4)}>
            <circle r={15} className="fill-good" stroke="#fff" strokeWidth={2} />
            <path d="M-6 0 L-2 5 L7 -5" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </g>
        <text x={180} y={196} textAnchor="middle" fontSize={15} fontWeight={600} className="fill-ink fs-in" style={at(4.2)}>{t('landing.scene.checked')}</text>
        <g className="fs-pop" style={at(4.7)}>
          <Pill x={100} y={214} w={160} cls="fill-teal-wash stroke-good" txt="fill-teal-ink" size={15}>{t('status.action_taken')}</Pill>
        </g>
      </g>
    </>
  ),
  commissioner: (t) => (
    <>
      <rect width={360} height={270} className="fill-hero" />
      <text x={16} y={28} fontSize={16} fontWeight={800} className="fill-navy">{t('landing.scene.wards')}</text>
      {(['green', 'green', 'amber', 'green', 'amber', 'green', 'amber', 'green', 'red', 'green', 'amber', 'green'] as Rag[]).map((r, n) => (
        <g key={n} transform={`translate(${16 + (n % 4) * 48} ${40 + Math.floor(n / 4) * 48})`}>
          <g className="fs-pop" style={at(0.3 + n * 0.05)}>
            <rect width={42} height={42} rx={8} className={RAG_WASH[r]} strokeWidth={2} />
            {n === 4 && <rect width={42} height={42} rx={8} className={`${RAG_WASH.green} fs-fade`} strokeWidth={3} style={at(2)} />}
            <text x={21} y={27} textAnchor="middle" fontSize={15} fontWeight={700} className="fill-navy">{n + 1}</text>
          </g>
          {n === 4 && <rect width={42} height={42} rx={8} fill="none" className="fs-ring stroke-good" strokeWidth={3} style={at(2)} />}
          {n === 4 && <rect x={-3} y={-3} width={48} height={48} rx={10} fill="none" className="stroke-navy fs-fade" strokeWidth={2} style={at(2)} />}
        </g>
      ))}
      {(['green', 'amber', 'red'] as Rag[]).map((r, n) => (
        <g key={r} transform={`translate(16 ${200 + n * 24})`}>
          <rect width={14} height={14} rx={4} className={RAG_WASH[r]} strokeWidth={2} />
          <text x={22} y={12} fontSize={14} fontWeight={600} className="fill-ink">{t(`rag.${r}`)}</text>
        </g>
      ))}
      <g className="fs-in" style={at(1.1)}>
        <rect x={214} y={40} width={132} height={186} rx={14} fill="#fff" className="stroke-line" />
        <circle cx={234} cy={62} r={6} className="fill-watch" />
        <circle cx={234} cy={62} r={6} className="fill-good fs-fade" style={at(2)} />
        <text x={246} y={68} fontSize={16} fontWeight={800} className="fill-navy">{t('landing.scene.ward')}</text>
        <text x={228} y={112} fontSize={34} fontWeight={800} className="fill-navy tabular">
          <Count from={76} to={83} d={2} />%
        </text>
        <text x={228} y={134} fontSize={14} fontWeight={600} className="fill-ink">{t('status.cleaned')}</text>
        <line x1={228} y1={148} x2={332} y2={148} className="stroke-line" />
        <text x={228} y={188} fontSize={30} fontWeight={800} className="fill-navy tabular">
          <Count from={64} to={72} d={2.2} />
          <tspan fontSize={15} fontWeight={600} className="fill-muted">/100</tspan>
        </text>
        <text x={228} y={210} fontSize={14} fontWeight={600} className="fill-ink">{t('landing.scene.score')}</text>
      </g>
    </>
  ),
};

/** One step's scene in a frame, with the bin it follows, the "Illustrative data" badge and Play again. */
export function FlowScene({ k }: { k: string }) {
  const { t } = useTranslation();
  const [run, setRun] = useState(0);
  return (
    <figure className="overflow-hidden rounded-2xl bg-card shadow-lg ring-1 ring-white/50">
      <svg key={run} viewBox="0 0 360 270" role="img" aria-label={t(`landing.scene.alt.${k}`)} className="block h-auto w-full bg-hero font-sans select-none">
        {SCENES[k](t)}
      </svg>
      <figcaption className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line px-3 py-1.5">
        <span className="text-sm font-semibold text-navy">{t('landing.scene.bin')}</span>
        <DemoBadge />
        <button type="button" onClick={() => setRun((r) => r + 1)} className="ml-auto inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-teal-ink hover:bg-teal-wash">
          <RotateCcw aria-hidden="true" className="size-4" />
          {t('landing.scene.again')}
        </button>
      </figcaption>
    </figure>
  );
}
