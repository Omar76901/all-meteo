import type { ReactNode } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { ConsensusHourlyPoint } from '../domain/consensus';
import { formatDayHour, formatHour } from '../domain/timeUtils';
import { WIND_LABEL, convertWind } from '../domain/units';
import { useI18n } from '../state/i18n';
import { useUnits } from '../state/units';
import { Icon } from './Icon';

interface Props { hourly: ConsensusHourlyPoint[]; startIdx: number; timezone: string | null }

type Domain = [number | 'auto', number | 'auto' | ((max: number) => number)];

const PERCENT = [0, 50, 100];

const AXIS = { stroke: 'var(--line)', tick: { fill: 'var(--muted)', fontSize: 13 }, tickLine: false } as const;
const TOOLTIP = {
  contentStyle: { background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 6, color: 'var(--ink)' },
  labelStyle: { color: 'var(--muted)' },
  formatter: (value: unknown) => (typeof value === 'number' ? Math.round(value * 10) / 10 : String(value ?? '')),
} as const;

export function ChartsSection({ hourly, startIdx, timezone }: Props) {
  const { t, lang } = useI18n();
  const { units } = useUnits();
  const wind = (v: number | null) => (v === null ? null : convertWind(v, units.wind));
  // The X axis uses the full ISO time as key: bare hours repeat over 48h and
  // would make the tooltip/dot snap to the first duplicate.
  const data = hourly.slice(startIdx, startIdx + 48).map(h => ({
    t: h.time,
    wind: wind(h.windSpeed),
    gusts: wind(h.windGusts),
    direction: h.windDirection,
    chance: h.precipitationProbability,
    pressure: h.pressure,
    humidity: h.humidity,
    uv: h.uvIndex,
  }));

  const chart = (title: string, domain: Domain, interval: number, lines: ReactNode, { ticks, after }: { ticks?: number[]; after?: ReactNode } = {}) => (
    <div className="mini-chart">
      <h3>{title}</h3>
      <ResponsiveContainer width="100%" height={150}>
        <LineChart data={data} margin={{ top: 6, right: 6, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="var(--line)" vertical={false} />
          <XAxis dataKey="t" tickFormatter={(iso: string) => formatHour(iso, timezone, lang)} {...AXIS} interval={interval} />
          <YAxis {...AXIS} axisLine={false} width={40} domain={domain} allowDecimals={false} ticks={ticks} tickCount={4} />
          <Tooltip {...TOOLTIP} labelFormatter={(iso: unknown) => (typeof iso === 'string' ? formatDayHour(iso, timezone, lang) : '')} />
          {lines}
        </LineChart>
      </ResponsiveContainer>
      {after}
    </div>
  );
  const single = (key: 'chance' | 'pressure' | 'humidity' | 'uv', colour: string) =>
    <Line dataKey={key} stroke={colour} strokeWidth={2} dot={false} name={t.charts[key]} />;

  return (
    <section className="wide">
      <h2>{t.charts.title}</h2>
      <div className="mini-charts">
        {chart(t.charts.wind(WIND_LABEL[units.wind]), [0, 'auto'], 5, (
          <>
            <Line dataKey="wind" stroke="var(--rain)" strokeWidth={2} dot={false} name={t.charts.windSpeed} />
            <Line dataKey="gusts" stroke="var(--rain)" strokeWidth={1.5} strokeDasharray="4 4" dot={false} name={t.charts.gusts} />
          </>
        ), { after: (
          <div className="wind-arrows" aria-hidden="true">
            {data.filter((_, i) => i % 3 === 0).map(d => (
              // the direction says where the wind comes from, the arrow where it goes
              <span key={d.t} style={{ transform: `rotate(${(d.direction ?? 0) + 180}deg)` }}>{d.direction !== null && <Icon name="arrow" />}</span>
            ))}
          </div>
        ) })}
        {chart(t.charts.chance, [0, 100], 5, single('chance', 'var(--rain)'), { ticks: PERCENT })}
        {chart(t.charts.pressure, ['auto', 'auto'], 11, single('pressure', 'var(--muted)'))}
        {chart(t.charts.humidity, [0, 100], 11, single('humidity', 'var(--ok)'), { ticks: PERCENT })}
        {chart(t.charts.uv, [0, max => Math.max(3, Math.ceil(max))], 11, single('uv', 'var(--temp)'))}
      </div>
    </section>
  );
}
