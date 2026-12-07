import { useTranslation } from 'react-i18next';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { fmtClock, fmtDayShort } from '../../lib/format';
import { Card } from '../../components/ui/Card';
import { Clock, TrendingUp } from 'lucide-react';

// Charts draw in once; under reduced motion they appear at once.
const DRAW = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const AXIS = { fontSize: 12, fill: '#5f6e79' };
const GRID = '#e6ecef';
const TOOLTIP = {
  contentStyle: { borderRadius: 12, border: '1px solid #e2e9ed', fontSize: 12, boxShadow: '0 8px 24px -8px rgb(31 58 77 / 0.25)' },
  labelStyle: { color: '#1f3a4d', fontWeight: 600 },
};

/** Punches by 15-minute slot. Single series: neutral fill, value in the tooltip and table text. */
export function CheckinChart({ minutes }: { minutes: number[] }) {
  const { t, i18n } = useTranslation();
  const start = Math.floor(Math.min(...minutes) / 15) * 15;
  const end = Math.ceil(Math.max(...minutes) / 15) * 15;
  const data: { slot: string; n: number }[] = [];
  for (let m = start; m < end; m += 15) {
    data.push({ slot: fmtClock(m, i18n.language), n: minutes.filter((x) => x >= m && x < m + 15).length });
  }
  const peak = data.reduce((a, b) => (b.n > a.n ? b : a), data[0]);
  return (
    <Card icon={Clock} id="checkin" title={t('attendance.checkin.title')} description={t('attendance.checkin.body')}>
      <div className="h-56" role="img" aria-label={data.map((d) => t('attendance.checkin.slot', { time: d.slot, n: d.n })).join('. ')}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 16, right: 4, bottom: 0, left: -18 }}>
            <defs>
              <linearGradient id="punchFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3a74c4" />
                <stop offset="100%" stopColor="#1f3a4d" />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={GRID} strokeDasharray="4 4" />
            <XAxis dataKey="slot" tick={AXIS} tickLine={false} axisLine={false} interval="preserveStartEnd" />
            <YAxis tick={AXIS} tickLine={false} axisLine={false} allowDecimals={false} />
            <Tooltip {...TOOLTIP} cursor={{ fill: '#eef3f5' }} formatter={(v) => [v as number, t('attendance.kpi.present')]} />
            <Bar isAnimationActive={DRAW} animationDuration={700} dataKey="n" fill="url(#punchFill)" radius={[4, 4, 0, 0]} maxBarSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 text-xs text-muted">{t('attendance.checkin.slot', { time: peak.slot, n: peak.n })}</p>
    </Card>
  );
}

/** City attendance % per day over the history window. One series, so no legend; the title names it. */
export function AttendanceTrend({ series }: { series: { d: number; pct: number }[] }) {
  const { t, i18n } = useTranslation();
  const data = [...series].sort((a, b) => b.d - a.d).map((p) => ({ day: fmtDayShort(p.d, i18n.language), pct: p.pct }));
  const lo = Math.floor(Math.min(...data.map((d) => d.pct)) - 2);
  return (
    <Card icon={TrendingUp} id="trend" title={t('attendance.trend.title')} description={t('attendance.trend.body')}>
      <div className="h-60" role="img" aria-label={`${t('attendance.trend.title')}: ${data[0].pct}% → ${data[data.length - 1].pct}%`}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
            <defs>
              <linearGradient id="attFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1f9e78" stopOpacity={0.4} />
                <stop offset="100%" stopColor="#1f9e78" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={GRID} strokeDasharray="4 4" />
            <XAxis dataKey="day" tick={AXIS} tickLine={false} axisLine={false} minTickGap={36} />
            <YAxis tick={AXIS} tickLine={false} axisLine={false} domain={[lo, 100]} unit="%" />
            <Tooltip {...TOOLTIP} formatter={(v) => [`${v}%`, t('attendance.trend.present')]} />
            <Area isAnimationActive={DRAW} animationDuration={700} type="monotone" dataKey="pct" stroke="#1f9e78" strokeWidth={2} fill="url(#attFill)" dot={false} activeDot={{ r: 4, stroke: '#fff', strokeWidth: 2 }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
