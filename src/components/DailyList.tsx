import { useMemo, useState } from 'react';
import { dayDetail, groupByDay } from '../domain/days';
import { isNight, sunTimes } from '../domain/scene';
import { formatTime, formatWeekday, localParts } from '../domain/timeUtils';
import type { DailyPoint, HourlyPoint } from '../domain/types';
import { fmtMm, fmtTemp, fmtWind } from '../domain/units';
import { describeWeather } from '../domain/weatherCodes';
import { useI18n } from '../state/i18n';
import { useUnits } from '../state/units';
import { Icon } from './Icon';
import { WeatherIcon } from './WeatherIcon';

interface Props { daily: DailyPoint[]; hourly: HourlyPoint[]; timezone: string | null }

/** km/h: gusts weaker than this are not worth a sentence. */
const NOTABLE_GUSTS = 40;

const SCALE: [number, [number, number, number]][] = [
  [-10, [91, 141, 214]], [0, [98, 182, 203]], [10, [131, 197, 160]], [20, [233, 196, 106]], [28, [242, 155, 90]], [38, [217, 87, 74]],
];

/** Cold to warm colour for a temperature in °C, the same for every day and city. */
function tempColour(celsius: number): string {
  const v = Math.max(SCALE[0][0], Math.min(SCALE[SCALE.length - 1][0], celsius));
  const i = Math.max(1, SCALE.findIndex(([limit]) => limit >= v));
  const [from, a] = SCALE[i - 1], [to, b] = SCALE[i];
  const k = (v - from) / (to - from);
  return `rgb(${a.map((channel, j) => Math.round(channel + (b[j] - channel) * k)).join(',')})`;
}

export function DailyList({ daily, hourly, timezone }: Props) {
  const { t, lang } = useI18n();
  const { units } = useUnits();
  const today = localParts(new Date().toISOString(), timezone).date;
  // undefined = not touched yet: the first day starts open
  const [openDate, setOpenDate] = useState<string | null | undefined>(undefined);
  const hoursByDay = useMemo(() => groupByDay(hourly, timezone), [hourly, timezone]);

  // a saved forecast may still start from yesterday
  const upcoming = daily.filter(d => d.date >= today);
  const days = (upcoming.length ? upcoming : daily).slice(0, 7);
  const open = openDate === undefined ? days[0]?.date : openDate;

  const temps = days.flatMap(d => [d.tempMin, d.tempMax]).filter((v): v is number => v !== null);
  const lowest = Math.min(...temps), range = Math.max(...temps) - lowest || 1;
  const time = (iso: string | null) => (iso ? formatTime(iso, timezone, lang) : '–');

  return (
    <section className="days">
      <h2>{t.daily.title}</h2>
      <div className="day-row day-head" aria-hidden="true">
        <span>{t.daily.day}</span><span>{t.daily.conditions}</span><span>{t.daily.rain}</span>
        <span className="day-ends"><span>{t.daily.low}</span><span>{t.daily.high}</span></span><span />
      </div>
      {days.map(d => {
        const isOpen = open === d.date;
        const detail = dayDetail(hoursByDay.get(d.date) ?? [], timezone);
        const sun = sunTimes(d);
        const chance = d.precipitationProbability;
        const summary = [
          detail.wettest ? t.daily.wettest(time(detail.wettest.time), fmtMm(detail.wettest.precipitation)) : detail.dry && t.daily.dry,
          detail.gusts !== null && detail.gusts >= NOTABLE_GUSTS && t.daily.gusts(fmtWind(detail.gusts, units.wind)),
        ].filter(Boolean).join(' ');
        return (
          <div key={d.date} className={`day ${isOpen ? 'is-open' : ''}`}>
            <button className="day-row" aria-expanded={isOpen} aria-controls={`day-${d.date}`} onClick={() => setOpenDate(isOpen ? null : d.date)}>
              <span className="day-name">{d.date === today ? t.daily.today : formatWeekday(d.date, lang)}</span>
              <span className="day-sky"><WeatherIcon code={d.weatherCode} /><span>{describeWeather(d.weatherCode, t)}</span></span>
              <span className={`day-rain ${(chance ?? 0) < 20 ? 'is-unlikely' : ''}`}>
                <svg viewBox="0 0 12 16" aria-hidden="true"><path fill="currentColor" d="M6 0q6 7.500 6 10.500a6 5.500 0 0 1-12 0Q0 7.500 6 0Z" /></svg>
                {chance === null ? '–' : `${Math.round(chance)}%`}
                {d.precipitationSum !== null && d.precipitationSum >= 0.1 && <small>{fmtMm(d.precipitationSum)}</small>}
              </span>
              <span className="day-temps">
                <span className="muted">{fmtTemp(d.tempMin, units.temp)}</span>
                <span className="bar">
                  {d.tempMin !== null && d.tempMax !== null && (
                    <i style={{
                      left: `${((d.tempMin - lowest) / range) * 100}%`,
                      width: `${Math.max(4, ((d.tempMax - d.tempMin) / range) * 100)}%`,
                      background: `linear-gradient(90deg, ${tempColour(d.tempMin)}, ${tempColour((d.tempMin + d.tempMax) / 2)}, ${tempColour(d.tempMax)})`,
                    }} />
                  )}
                </span>
                <b>{fmtTemp(d.tempMax, units.temp)}</b>
              </span>
              <Icon name="chevron" className="day-chevron" />
            </button>
            <div className="day-more" id={`day-${d.date}`}>
              <div>
                {summary && <p className="day-summary">{summary}</p>}
                {detail.slots.length > 0 && (
                  <ul className="slots">
                    {detail.slots.map(s => (
                      <li key={s.time} className={s.past ? 'is-past' : undefined}>
                        <small>{time(s.time)}</small>
                        <WeatherIcon code={s.weatherCode} night={isNight(s.time, daily)} />
                        <b>{fmtTemp(s.temperature, units.temp)}</b>
                        <small className="slot-rain">{(s.precipitation ?? 0) >= 0.1 && fmtMm(s.precipitation)}</small>
                      </li>
                    ))}
                  </ul>
                )}
                <dl className="day-facts">
                  <div><dt>{t.daily.rain}</dt><dd>{fmtMm(d.precipitationSum)}</dd></div>
                  <div><dt>{t.daily.windMax}</dt><dd>{fmtWind(d.windSpeedMax, units.wind)}</dd></div>
                  <div><dt>{t.daily.uvMax}</dt><dd>{detail.uv === null ? '–' : Math.round(detail.uv)}</dd></div>
                  <div><dt>{t.daily.sunrise}</dt><dd>{time(sun.sunrise)}</dd></div>
                  <div><dt>{t.daily.sunset}</dt><dd>{time(sun.sunset)}</dd></div>
                </dl>
              </div>
            </div>
          </div>
        );
      })}
    </section>
  );
}
