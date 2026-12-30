import type { ConsensusHourlyPoint } from '../domain/consensus';
import { formatHour } from '../domain/timeUtils';
import { fmtTemp } from '../domain/units';
import { getWeatherInfo } from '../domain/weatherCodes';
import { useI18n } from '../state/i18n';
import { useUnits } from '../state/units';

interface Props { hourly: ConsensusHourlyPoint[]; startIdx: number; timezone: string | null }

export function HourlyStrip({ hourly, startIdx, timezone }: Props) {
  const { t, lang } = useI18n();
  const { units } = useUnits();
  const slice = hourly.slice(startIdx, startIdx + 24);
  return (
    <section className="panel">
      <p className="panel-title">{t.hourly.title}</p>
      <div className="flex gap-1 overflow-x-auto pb-1">
        {slice.map((h, i) => (
          <div key={h.time} className={`shrink-0 w-14 text-center rounded-lg py-2 ${i === 0 ? 'bg-sky-500/15 border border-sky-500/40' : ''}`}>
            <p className="text-[10px] text-slate-500">{i === 0 ? t.hourly.now : formatHour(h.time, timezone, lang)}</p>
            <p className="text-base my-1">{getWeatherInfo(h.weatherCode).icon}</p>
            <p className="text-xs text-amber-300">{fmtTemp(h.temperature, units.temp)}</p>
            <p className="text-[9px] text-sky-400">
              {h.precipitationProbability === null ? '' : `${Math.round(h.precipitationProbability)}%`}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
