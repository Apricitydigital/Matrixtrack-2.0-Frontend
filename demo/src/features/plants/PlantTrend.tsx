import { useTranslation } from 'react-i18next';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { fmtDayShort, fmtDec } from '../../lib/format';
import { Card } from '../../components/ui/Card';
import { TrendingUp } from 'lucide-react';

// Charts draw in once; under reduced motion they appear at once.
const DRAW = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Validated pair (CVD-separable), same unit on one axis. Legend + tooltip carry the names.
const RECEIVED = '#3a74c4';
const RECOVERED = '#1f9e78';

export function PlantTrend({ series }: { series: { d: number; received: number | null; recovered: number | null }[] }) {
  const { t, i18n } = useTranslation();
  const data = series.map((p) => ({ ...p, day: fmtDayShort(p.d, i18n.language) }));
  const mt = (v: unknown) => (v === null || v === undefined ? '–' : t('plants.mt', { n: fmtDec(v as number) }));
  return (
    <Card icon={TrendingUp} id="plant-trend" title={t('plants.trend.title')} description={t('plants.trend.body')}>
      <ul className="mb-2 flex flex-wrap gap-4 text-xs text-ink">
        <li className="flex items-center gap-1.5">
          <span aria-hidden="true" className="inline-block h-0.5 w-4 rounded" style={{ background: RECEIVED }} />
          {t('plants.trend.received')}
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden="true" className="inline-block h-0.5 w-4 rounded" style={{ background: RECOVERED }} />
          {t('plants.trend.recovered')}
        </li>
      </ul>
      <div className="h-64" role="img" aria-label={t('plants.trend.title')}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -10 }}>
            <defs>
              <linearGradient id="recvFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={RECEIVED} stopOpacity={0.3} />
                <stop offset="100%" stopColor={RECEIVED} stopOpacity={0} />
              </linearGradient>
              <linearGradient id="recoFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={RECOVERED} stopOpacity={0.35} />
                <stop offset="100%" stopColor={RECOVERED} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="#e2e9ed" strokeDasharray="4 4" />
            <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#5f6e79' }} tickLine={false} axisLine={false} minTickGap={30} />
            <YAxis tick={{ fontSize: 12, fill: '#5f6e79' }} tickLine={false} axisLine={false} unit=" MT" width={64} />
            <Tooltip
              contentStyle={{ borderRadius: 12, border: '1px solid #e2e9ed', fontSize: 12, boxShadow: '0 8px 24px -8px rgb(31 58 77 / 0.25)' }}
              labelStyle={{ color: '#1f3a4d', fontWeight: 600 }}
              formatter={(v, name) => [mt(v), name === 'received' ? t('plants.trend.received') : t('plants.trend.recovered')]}
            />
            <Area isAnimationActive={DRAW} animationDuration={700} type="monotone" dataKey="received" stroke={RECEIVED} fill="url(#recvFill)" strokeWidth={2.5} dot={false} connectNulls={false} activeDot={{ r: 4, stroke: '#fff', strokeWidth: 2 }} />
            <Area isAnimationActive={DRAW} animationDuration={700} type="monotone" dataKey="recovered" stroke={RECOVERED} fill="url(#recoFill)" strokeWidth={2.5} dot={false} connectNulls={false} activeDot={{ r: 4, stroke: '#fff', strokeWidth: 2 }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
