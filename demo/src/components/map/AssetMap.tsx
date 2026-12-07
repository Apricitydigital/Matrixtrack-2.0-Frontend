import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { city } from '../../data';
import { CELL, cellOrigin, toSvg } from './geometry';
import type { Asset, Pos, Ward } from '../../types';

export type DotState = 'clean' | 'notClean' | 'pending' | 'notVisited';

export interface Dot {
  asset: Asset;
  state: DotState;
  /** Where the dot links (latest report), if anywhere. */
  to?: string;
}

const DOT_CLASS: Record<DotState, string> = {
  clean: 'fill-good stroke-white',
  notClean: 'fill-act stroke-white',
  pending: 'fill-watch stroke-white',
  notVisited: 'fill-white stroke-[#8796a0]',
};

interface Props {
  ward: Ward;
  dots: Dot[];
  label: string;
  /** Zoom to a point (half-width in metres). Default: whole ward. */
  focus?: { center: Pos; half: number };
  /** Highlighted asset and the photo's geo-tag. */
  highlight?: { asset: Asset; photo: Pos; photoLabel: string; assetLabel: string };
}

/** Drawn map of one ward: faint street grid, asset dots and an optional photo pin. Works offline. */
export function AssetMap({ ward, dots, label, focus, highlight }: Props) {
  const { t } = useTranslation();
  const o = cellOrigin(ward);
  const view = focus
    ? (() => {
        const c = toSvg(focus.center);
        return { x: c.x - focus.half, y: c.y - focus.half, w: focus.half * 2, h: focus.half * 2 };
      })()
    : { x: o.x, y: o.y, w: CELL, h: CELL };
  const unit = view.w / 1000; // stroke/radius scale so marks look the same at any zoom
  const scaleM = focus ? (focus.half >= 200 ? 100 : 50) : 200;

  const streets: number[] = [];
  for (let s = 100; s < CELL; s += 200) streets.push(s);

  return (
    <svg viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} className="h-auto w-full rounded-xl" role="group" aria-label={label}>
      <rect x={o.x} y={o.y} width={CELL} height={CELL} className="fill-[#f3f6f7]" />
      {/* Faint street grid for orientation */}
      <g aria-hidden="true" className="stroke-[#e2e8ec]" strokeWidth={6 * unit}>
        {streets.map((s) => (
          <line key={`v${s}`} x1={o.x + s} y1={o.y} x2={o.x + s} y2={o.y + CELL} />
        ))}
        {streets.map((s) => (
          <line key={`h${s}`} x1={o.x} y1={o.y + s} x2={o.x + CELL} y2={o.y + s} />
        ))}
      </g>
      <rect x={o.x} y={o.y} width={CELL} height={CELL} className="fill-none stroke-[#c9d3d9]" strokeWidth={6} aria-hidden="true" />

      {dots.map(({ asset, state, to }) => {
        const p = toSvg(asset.pos);
        const isHi = highlight?.asset.id === asset.id;
        const faded = highlight && !isHi;
        const r = (faded ? 9 : 15) * unit;
        const mark = (
          <>
            <circle cx={p.x} cy={p.y} r={26 * unit} className="fill-transparent" />
            <circle
              cx={p.x}
              cy={p.y}
              r={r}
              strokeWidth={3 * unit}
              className={`${DOT_CLASS[state]} ${faded ? 'opacity-40' : ''}`}
            />
          </>
        );
        const name = `${asset.code}, ${t(`modules.${asset.module}`)}. ${t(
          state === 'notVisited' ? 'ward.map.notVisited' : `ward.map.${state}`,
          { days: city.windowDays },
        )}`;
        return to && !highlight ? (
          <Link key={asset.id} to={to} aria-label={name} className="focus:outline-none [&:focus-visible>circle:last-child]:stroke-navy">
            {mark}
          </Link>
        ) : (
          <g key={asset.id} aria-hidden="true">
            {mark}
          </g>
        );
      })}

      {highlight &&
        (() => {
          const a = toSvg(highlight.asset.pos);
          const ph = toSvg(highlight.photo);
          const s = unit;
          return (
            <g>
              <circle cx={a.x} cy={a.y} r={46 * s} className="fill-navy/10 stroke-navy" strokeWidth={3 * s} strokeDasharray={`${8 * s} ${6 * s}`}>
                <title>{highlight.assetLabel}</title>
              </circle>
              <line x1={a.x} y1={a.y} x2={ph.x} y2={ph.y} className="stroke-navy" strokeWidth={2 * s} />
              {/* Pin with its tip on the photo location */}
              <path
                transform={`translate(${ph.x} ${ph.y}) scale(${s * 3.2}) translate(-12 -24)`}
                d="M12 0C6.5 0 2 4.4 2 9.8 2 17 12 24 12 24s10-7 10-14.2C22 4.4 17.5 0 12 0z"
                className="fill-act stroke-white"
                strokeWidth={1.5}
              >
                <title>{highlight.photoLabel}</title>
              </path>
              <circle cx={ph.x} cy={ph.y - 45 * s} r={6 * s} className="fill-white" aria-hidden="true" />
            </g>
          );
        })()}

      {/* Scale bar */}
      <g aria-hidden="true" transform={`translate(${view.x + view.w * 0.05} ${view.y + view.h * 0.94})`}>
        <rect x={-8 * unit} y={-40 * unit} width={scaleM + 16 * unit + 70 * unit} height={52 * unit} rx={8 * unit} className="fill-white/85" />
        <line x1={0} y1={0} x2={scaleM} y2={0} className="stroke-navy" strokeWidth={4 * unit} />
        <line x1={0} y1={-10 * unit} x2={0} y2={0} className="stroke-navy" strokeWidth={4 * unit} />
        <line x1={scaleM} y1={-10 * unit} x2={scaleM} y2={0} className="stroke-navy" strokeWidth={4 * unit} />
        <text x={scaleM + 10 * unit} y={0} className="fill-navy font-semibold" style={{ fontSize: 26 * unit }}>
          {t('ward.map.scale', { m: scaleM })}
        </text>
      </g>
    </svg>
  );
}
