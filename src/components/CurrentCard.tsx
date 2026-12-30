import type { Agreement, ConsensusHourlyPoint } from '../domain/consensus';
import { sceneFor } from '../domain/scene';
import type { DailyPoint } from '../domain/types';
import { convertTemp, fmtTemp } from '../domain/units';
import { describeWeather } from '../domain/weatherCodes';
import { useI18n } from '../state/i18n';
import { useUnits } from '../state/units';
import { WeatherScene } from './WeatherScene';

interface Props {
  current: ConsensusHourlyPoint;
  daily: DailyPoint[];
  agreement: Agreement;
  sourcesTotal: number;
  failedCount: number;
  cityName: string;
}

const AGREEMENT_COLOUR: Record<Agreement, string> = { high: 'var(--ok)', medium: 'var(--warn)', low: 'var(--bad)' };

export function CurrentCard({ current, daily, agreement, sourcesTotal, failedCount, cityName }: Props) {
  const { units } = useUnits();
  const { t } = useI18n();
  const temp = (v: number | null | undefined) => fmtTemp(v, units.temp);
  const temp1 = (v: number) => `${convertTemp(v, units.temp).toFixed(1)}°`;
  const scene = sceneFor(current, daily);
  const today = daily[0];

  const temps = Object.values(current.temperatureBySource).filter((v): v is number => v !== null);
  const lowest = Math.min(...temps), highest = Math.max(...temps);
  const position = (v: number) => `${highest > lowest ? ((v - lowest) / (highest - lowest)) * 98 : 49}%`;

  return (
    <section>
      <WeatherScene scene={scene}>
        <h1>{cityName}</h1>
        <p className="scene-temp">{temp(current.temperature)}</p>
        <p className="scene-sky">{describeWeather(current.weatherCode, t)}{scene.kind === 'wind' && `, ${t.current.windy}`}</p>
        <p>{t.current.feelsLike} {temp(current.apparentTemperature)}</p>
        {today && <p>{t.current.today} {temp(today.tempMin)} / {temp(today.tempMax)}</p>}
      </WeatherScene>

      <div className="agreement">
        <strong style={{ color: AGREEMENT_COLOUR[agreement] }}>{t.current.agreement[agreement]}</strong>
        {temps.length > 1 && (
          <div className="agreement-scale" aria-hidden="true">
            {temps.map((v, i) => <i key={i} style={{ left: position(v) }} />)}
            {current.temperature !== null && <i className="is-consensus" style={{ left: position(current.temperature) }} />}
          </div>
        )}
        <div className="agreement-ends">
          {temps.length > 1 && <span>{temp1(lowest)}</span>}
          <span className="muted">{t.current.sources(sourcesTotal - failedCount, sourcesTotal)}</span>
          {temps.length > 1 && <span>{temp1(highest)}</span>}
        </div>
      </div>
    </section>
  );
}
