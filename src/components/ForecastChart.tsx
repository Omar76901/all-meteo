import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import type { ConsensusHourlyPoint } from '../domain/consensus';
import { isNight } from '../domain/scene';
import { formatDayHour, formatTime } from '../domain/timeUtils';
import type { DailyPoint } from '../domain/types';
import { convertTemp } from '../domain/units';
import { describeWeather } from '../domain/weatherCodes';
import { useI18n } from '../state/i18n';
import { useUnits } from '../state/units';
import { WeatherIcon } from './WeatherIcon';

interface Props { hourly: ConsensusHourlyPoint[]; daily: DailyPoint[]; startIdx: number; timezone: string | null }

const HEIGHT = 310, LEFT = 36, RIGHT = 8;
const TEMP_TOP = 50, TEMP_HEIGHT = 180, PLOT_TOP = 44, PLOT_BOTTOM = 280, RAIN_HEIGHT = 42;

/** Temperature with the range between sources, rain, sky and night hours of the next 48 hours. */
export function ForecastChart({ hourly, daily, startIdx, timezone }: Props) {
  const { t, lang } = useI18n();
  const { units } = useUnits();
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(700);
  const [selected, setSelected] = useState(0);

  // drawn at the real width, so texts and lines keep their size on every screen
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => { if (el.clientWidth > 0) setWidth(el.clientWidth); };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const points = hourly.slice(startIdx, startIdx + 49).flatMap(h => {
    if (h.temperature === null) return [];
    const temps = [h.temperature, ...Object.values(h.temperatureBySource).filter((v): v is number => v !== null)];
    const show = (v: number) => convertTemp(v, units.temp);
    return [{ ...h, temp: show(h.temperature), low: show(Math.min(...temps)), high: show(Math.max(...temps)), night: isNight(h.time, daily) }];
  });
  const last = points.length - 1;
  const current = points[Math.min(selected, last)];

  const min = Math.floor(Math.min(...points.map(p => p.low)) - 1), max = Math.ceil(Math.max(...points.map(p => p.high)) + 1);
  const x = (i: number) => LEFT + (i * (width - LEFT - RIGHT)) / Math.max(1, last);
  const y = (v: number) => TEMP_TOP + ((max - v) / (max - min)) * TEMP_HEIGHT;
  const line = (values: number[], from = 0) => values.map((v, i) => `${i ? 'L' : 'M'}${x(from ? from - i : i)} ${y(v)}`).join('');
  const step = Math.max(1, Math.ceil((max - min) / 4));
  const ticks = points.length ? Array.from({ length: Math.floor((max - min) / step) + 1 }, (_, i) => min + i * step) : [];
  const rainMax = Math.max(2, ...points.map(p => p.precipitation ?? 0));
  const labelEvery = width < 600 ? 8 : 4;

  const select = (i: number) => setSelected(Math.max(0, Math.min(last, i)));
  const onPointer = (e: PointerEvent<HTMLDivElement>) => {
    const offset = e.clientX - e.currentTarget.getBoundingClientRect().left - LEFT;
    select(Math.round((offset / (width - LEFT - RIGHT)) * last));
  };
  const onKey = (e: KeyboardEvent) => {
    const i = Math.min(selected, last);
    const target = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: last }[e.key];
    if (target === undefined) return;
    e.preventDefault();
    select(target);
  };

  const details = current && [
    `${current.low.toFixed(1)}° – ${current.high.toFixed(1)}°`,
    current.precipitation !== null && `${current.precipitation.toFixed(1)} mm/h`,
    current.precipitationProbability !== null && t.forecast.chance(Math.round(current.precipitationProbability)),
    describeWeather(current.weatherCode, t).toLowerCase(),
  ].filter(Boolean).join(', ');
  const when = current ? formatDayHour(current.time, timezone, lang) : '';

  return (
    <section className="forecast">
      <h2>{t.forecast.title}</h2>
      <p className="legend">
        <span className="legend-temp">{t.forecast.consensus}</span>
        <span className="legend-range">{t.forecast.range}</span>
        <span className="legend-rain">{t.forecast.rain}</span>
      </p>
      <div
        ref={box}
        className="plot"
        role="slider"
        tabIndex={0}
        aria-label={t.forecast.title}
        aria-valuemin={0}
        aria-valuemax={Math.max(0, last)}
        aria-valuenow={Math.max(0, Math.min(selected, last))}
        aria-valuetext={current ? `${when}: ${Math.round(current.temp)}°, ${details}` : undefined}
        onPointerMove={onPointer}
        onPointerDown={onPointer}
        onKeyDown={onKey}
      >
        <svg height={HEIGHT} viewBox={`0 0 ${width} ${HEIGHT}`} aria-hidden="true">
          {points.map((p, i) => p.night && i < last && (
            <rect key={p.time} x={x(i)} y={PLOT_TOP} width={x(i + 1) - x(i)} height={PLOT_BOTTOM - PLOT_TOP} fill="var(--night)" shapeRendering="crispEdges" />
          ))}
          {ticks.map(v => (
            <g key={v}><path d={`M${LEFT} ${y(v)}H${width - RIGHT}`} stroke="var(--line)" /><text x="0" y={y(v) + 4}>{v}°</text></g>
          ))}
          {points.length > 1 && (
            <>
              <path d={`${line(points.map(p => p.high))}${line(points.map(p => p.low).reverse(), last).replace('M', 'L')}Z`} fill="var(--temp)" opacity=".25" />
              <path d={line(points.map(p => p.temp))} fill="none" stroke="var(--temp)" strokeWidth="3" strokeLinejoin="round" />
            </>
          )}
          {points.map((p, i) => {
            const h = ((p.precipitation ?? 0) / rainMax) * RAIN_HEIGHT;
            return h > 0 && <rect key={p.time} x={x(i) - 3} y={PLOT_BOTTOM - h} width="6" height={h} fill="var(--rain)" />;
          })}
          {points.map((p, i) => i % labelEvery === 0 && (
            <g key={p.time}>
              <text x={x(i)} y="302" textAnchor={i === 0 ? 'start' : x(i) > width - 24 ? 'end' : 'middle'}>{formatTime(p.time, timezone, lang)}</text>
              <WeatherIcon code={p.weatherCode} night={p.night} x={Math.min(width - 28, Math.max(LEFT - 4, x(i) - 13))} y={8} size={26} />
            </g>
          ))}
          {current && <path d={`M${x(Math.min(selected, last))} ${PLOT_TOP}V${PLOT_BOTTOM}`} stroke="var(--ink)" />}
        </svg>
      </div>
      {current && <p className="readout"><strong>{when}</strong> {Math.round(current.temp)}° <span className="muted">({details})</span></p>}
    </section>
  );
}
