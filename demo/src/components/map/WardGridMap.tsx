import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { wards } from '../../data';
import { RAG_WASH } from '../../lib/rag';
import { RagBadge } from '../ui/RagBadge';
import { CELL, cellOrigin, zoneBorders } from './geometry';
import type { Rag, Ward } from '../../types';
import { wardLabel } from '../../lib/city';

export interface CellValue {
  display: string;
  rag: Rag | null;
}

interface Props {
  zoneId: string;
  metricLabel: string;
  valueFor: (w: Ward) => CellValue;
}

/**
 * Drawn ward grid (not to scale, no map tiles, works offline). Wards in the zone are coloured
 * by the chosen metric and link to their ward page; other zones are shown faded for context.
 */
export function WardGridMap({ zoneId, metricLabel, valueFor }: Props) {
  const { t } = useTranslation();
  const inZone = wards.filter((w) => w.zoneId === zoneId);
  const origins = inZone.map(cellOrigin);
  const pad = CELL * 0.35;
  const minX = Math.min(...origins.map((o) => o.x)) - pad;
  const minY = Math.min(...origins.map((o) => o.y)) - pad;
  const maxX = Math.max(...origins.map((o) => o.x)) + CELL + pad;
  const maxY = Math.max(...origins.map((o) => o.y)) + CELL + pad;
  const gap = 18;

  return (
    <div>
      <svg
        viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`}
        className="h-auto w-full rounded-xl bg-[#f3f6f7]"
        role="group"
        aria-label={t('zone.map.title')}
      >
        {/* Other zones, faded */}
        {wards
          .filter((w) => w.zoneId !== zoneId)
          .map((w) => {
            const o = cellOrigin(w);
            return (
              <g key={w.id} aria-hidden="true">
                <rect x={o.x + gap / 2} y={o.y + gap / 2} width={CELL - gap} height={CELL - gap} rx={40} className="fill-[#e6ecef]" />
                <text x={o.x + CELL / 2} y={o.y + CELL / 2 + 30} textAnchor="middle" className="fill-muted text-[90px] font-semibold">
                  {w.n}
                </text>
              </g>
            );
          })}

        {/* Zone borders */}
        {zoneBorders().map((s, i) => (
          <line key={i} {...s} className="stroke-[#c9d3d9]" strokeWidth={8} aria-hidden="true" />
        ))}

        {/* Wards in this zone */}
        {inZone.map((w) => {
          const o = cellOrigin(w);
          const v = valueFor(w);
          const wardName = wardLabel(w.n, t);
          return (
            <Link
              key={w.id}
              to={`/commissioner/ward/${w.id}`}
              aria-label={t('zone.map.cellLabel', {
                ward: wardName,
                metric: metricLabel,
                value: v.display,
                rag: v.rag ? t(`rag.${v.rag}`) : '',
              })}
              className="group focus:outline-none"
            >
              <rect
                x={o.x + gap / 2}
                y={o.y + gap / 2}
                width={CELL - gap}
                height={CELL - gap}
                rx={40}
                strokeWidth={10}
                className={`${v.rag ? RAG_WASH[v.rag] : 'fill-white stroke-quiet'} transition-[stroke-width] group-hover:[stroke-width:22] group-focus-visible:stroke-navy group-focus-visible:[stroke-width:26]`}
              />
              <text x={o.x + CELL / 2} y={o.y + CELL * 0.42} textAnchor="middle" className="fill-navy text-[110px] font-bold">
                {t('places.ward', { n: w.n })}
              </text>
              <text x={o.x + CELL / 2} y={o.y + CELL * 0.68} textAnchor="middle" className="fill-navy text-[150px] font-bold">
                {v.display}
              </text>
            </Link>
          );
        })}
      </svg>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
        <RagBadge rag="green" />
        <RagBadge rag="amber" />
        <RagBadge rag="red" />
        <span className="ml-1 inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="inline-block size-3 rounded-sm bg-[#e6ecef]" />
          {t('zone.map.otherZones')}
        </span>
      </div>
    </div>
  );
}
