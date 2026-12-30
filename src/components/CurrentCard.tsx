import type { Agreement, ConsensusHourlyPoint } from '../domain/consensus';
import type { DailyPoint } from '../domain/types';
import { convertTempDelta, fmtTemp, fmtWind } from '../domain/units';
import { describeWeather, getWeatherInfo } from '../domain/weatherCodes';
import { useI18n } from '../state/i18n';
import { useUnits } from '../state/units';

interface Props {
  current: ConsensusHourlyPoint;
  today: DailyPoint | undefined;
  agreement: Agreement;
  sourcesTotal: number;
  failedCount: number;
  cityName: string;
}

const AGREEMENT_STYLE: Record<Agreement, string> = {
  high: 'text-emerald-400 border-emerald-400/40',
  medium: 'text-amber-400 border-amber-400/40',
  low: 'text-rose-400 border-rose-400/40',
};

const pct = (v: number | null, unit: string) => (v === null ? '–' : `${Math.round(v)}${unit}`);

export function CurrentCard({ current, today, agreement, sourcesTotal, failedCount, cityName }: Props) {
  const { units } = useUnits();
  const { t } = useI18n();
  const temp = (v: number | null | undefined) => fmtTemp(v, units.temp);
  const info = getWeatherInfo(current.weatherCode);
  return (
    <section className="panel">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-sky-400 uppercase tracking-widest">{cityName}</p>
          <p className="text-6xl font-light text-amber-400 my-1">{temp(current.temperature)}</p>
          <p className="text-slate-300">{`${info.icon} ${describeWeather(current.weatherCode, t)}`}</p>
          <p className="text-xs text-slate-500 mt-1">
            {t.current.feelsLike} {temp(current.apparentTemperature)}
            {today && <> · {t.current.min} {temp(today.tempMin)} / {t.current.max} {temp(today.tempMax)}</>}
          </p>
        </div>
        <div className="flex flex-col items-end gap-2 text-right">
          <span className={`text-[10px] uppercase tracking-wider border rounded-full px-2 py-1 ${AGREEMENT_STYLE[agreement]}`}>
            {t.current.agreement[agreement]}
            {current.temperatureSpread !== null && ` ±${convertTempDelta(current.temperatureSpread / 2, units.temp).toFixed(1)}°`}
          </span>
          <span className="text-[10px] text-slate-400 border border-slate-700 rounded-full px-2 py-1">
            {sourcesTotal - failedCount}/{sourcesTotal} {t.current.sources}
          </span>
        </div>
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mt-4 text-center">
        {[
          [`💧 ${t.current.humidity}`, pct(current.humidity, '%')],
          [`🌧️ ${t.current.rain}`, pct(current.precipitationProbability, '%')],
          [`💨 ${t.current.wind}`, fmtWind(current.windSpeed, units.wind)],
          [`🌬️ ${t.current.gusts}`, fmtWind(current.windGusts, units.wind)],
          [`📉 ${t.current.pressure}`, pct(current.pressure, ' hPa')],
          ['🔆 UV', pct(current.uvIndex, '')],
        ].map(([label, value]) => (
          <div key={label} className="bg-slate-950/40 border border-slate-800 rounded-lg py-2 px-1">
            <p className="text-[9px] text-slate-500">{label}</p>
            <p className="text-sm">{value}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
