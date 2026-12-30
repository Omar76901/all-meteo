import { useEffect, useState } from 'react';
import { AQI_LEVELS, aqiBand, fetchAirQuality, pollenLevel, type AirQuality, type PollenLevel, type PollutantId } from '../api/airQuality';
import { formatTime } from '../domain/timeUtils';
import { useI18n } from '../state/i18n';

/** `refreshKey` changes at every forecast update, so air quality is refreshed along with it. */
interface Props { lat: number; lon: number; timezone: string | null; refreshKey: number }

const SYMBOL: Record<PollutantId, string> = { pm2_5: 'PM2.5', pm10: 'PM10', no2: 'NO₂', ozone: 'O₃' };
const POLLEN_COLOUR: Record<PollenLevel, string> = { low: 'var(--aqi-1)', medium: 'var(--aqi-2)', high: 'var(--aqi-4)' };

const bandColour = (aqi: number) => `var(--aqi-${aqiBand(aqi)})`;
/** The scale is drawn up to 120: six bands of the same width, the last one is open-ended. */
const fraction = (aqi: number) => Math.min(1, Math.max(0, aqi / 120));

function Gauge({ aqi, label }: { aqi: number; label: string }) {
  const point = (f: number) => [100 - 82 * Math.cos(Math.PI * f), 100 - 82 * Math.sin(Math.PI * f)];
  const [x, y] = point(fraction(aqi));
  return (
    <svg className="gauge" viewBox="0 0 200 116" role="img" aria-label={`${Math.round(aqi)}, ${label}`}>
      {AQI_LEVELS.map((level, i) => (
        <path
          key={level}
          d={`M${point(i / 6 + 0.008)}A82 82 0 0 1 ${point((i + 1) / 6 - 0.008)}`}
          fill="none" stroke={`var(--aqi-${i})`} strokeWidth="16" opacity={i === aqiBand(aqi) ? 1 : 0.38}
        />
      ))}
      <circle cx={x} cy={y} r="11" fill="var(--ink)" stroke="var(--bg)" strokeWidth="4" />
      <text className="gauge-value" x="100" y="88" textAnchor="middle">{Math.round(aqi)}</text>
      <text x="100" y="109" textAnchor="middle">EAQI</text>
    </svg>
  );
}

export function AirQualityCard({ lat, lon, timezone, refreshKey }: Props) {
  const { t, lang } = useI18n();
  const [aq, setAq] = useState<AirQuality | null>(null);

  useEffect(() => setAq(null), [lat, lon]);

  useEffect(() => {
    let cancelled = false;
    fetchAirQuality(lat, lon)
      .then(d => { if (!cancelled) setAq(d); })
      // secondary data: if the service does not answer, the panel simply does not appear
      .catch(() => {});
    return () => { cancelled = true; };
  }, [lat, lon, refreshKey]);

  if (!aq || aq.aqi === null) return null;
  const level = AQI_LEVELS[aqiBand(aq.aqi)];
  const hours = aq.next24h;
  const highest = Math.max(100, ...hours.map(h => h.aqi));
  const cleanest = hours.length ? hours.reduce((best, h) => (h.aqi < best.aqi ? h : best)) : null;
  const time = (iso: string) => formatTime(iso, timezone, lang);
  // the overall index is the worst pollutant; it may also be one we do not list (SO₂)
  const main = aq.pollutants.find(p => p.index !== null && Math.round(p.index) >= Math.round(aq.aqi!));

  return (
    <section className="air">
      <h2>{t.air.title}</h2>
      <div className="air-now">
        <Gauge aqi={aq.aqi} label={t.air.levels[level]} />
        <div>
          <h3>{t.air.now(t.air.levels[level])}</h3>
          <p>{t.air.advice[level]}</p>
        </div>
      </div>

      {cleanest && hours.length > 1 && (
        <>
          <p className="air-sub">{t.air.next24}<span>{t.air.cleanest(time(cleanest.time))}</span></p>
          <div className="air-hours" role="img" aria-label={`${t.air.next24}: ${t.air.cleanest(time(cleanest.time))}`}>
            {hours.map(h => (
              <i
                key={h.time}
                title={`${time(h.time)}: ${Math.round(h.aqi)}, ${t.air.levels[AQI_LEVELS[aqiBand(h.aqi)]]}`}
                style={{ height: `${(h.aqi / highest) * 100}%`, background: bandColour(h.aqi) }}
              />
            ))}
          </div>
          <div className="air-axis" aria-hidden="true">
            {[...new Set([0, 6, 12, 18, hours.length - 1])].filter(i => i < hours.length).map(i => <span key={i}>{time(hours[i].time)}</span>)}
          </div>
        </>
      )}

      {aq.pollutants.length > 0 && (
        <>
          <p className="air-sub">{t.air.pollutants}{main && <span>{t.air.mainly(SYMBOL[main.id])}</span>}</p>
          {aq.pollutants.map(p => (
            <div key={p.id} className="pollutant">
              <span>{SYMBOL[p.id]}<small>{t.air.names[p.id]}</small></span>
              <span className="bar">
                {p.index !== null && <i style={{ left: 0, width: `${Math.max(2, fraction(p.index) * 100)}%`, background: bandColour(p.index) }} />}
              </span>
              <span>{Math.round(p.value)} <span className="muted">µg/m³</span></span>
              <span>{p.index !== null && <><i className="dot" style={{ background: bandColour(p.index) }} />{t.air.levels[AQI_LEVELS[aqiBand(p.index)]]}</>}</span>
            </div>
          ))}
        </>
      )}

      {aq.pollen.length > 0 && (
        <>
          <p className="air-sub">{t.air.pollenTitle}</p>
          <ul className="pollen">
            {aq.pollen.map(p => {
              const l = pollenLevel(p.value);
              return (
                <li key={p.type}>
                  <i className="dot" style={{ background: POLLEN_COLOUR[l] }} />
                  {t.air.pollen[p.type]}, {t.air.pollenLevels[l]} <span className="muted">{Math.round(p.value)}/m³</span>
                </li>
              );
            })}
          </ul>
        </>
      )}
      <p className="credit">{t.air.credit}</p>
    </section>
  );
}
