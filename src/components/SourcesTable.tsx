import { SOURCE_LABELS } from '../api/sources';
import type { ConsensusForecast } from '../domain/consensus';
import { currentHourIndex } from '../domain/timeUtils';
import type { SourceForecast } from '../domain/types';
import { WIND_LABEL, convertTemp, convertWind } from '../domain/units';
import { useI18n } from '../state/i18n';
import { useUnits } from '../state/units';

interface Props {
  sources: SourceForecast[];
  failed: { id: string; name: string }[];
  consensus: ConsensusForecast;
}

const fmt = (v: number | null | undefined, unit = '') => (v == null ? '–' : `${Math.round(v * 10) / 10}${unit}`);

export function SourcesTable({ sources, failed, consensus }: Props) {
  const { t } = useI18n();
  const { units } = useUnits();
  const failedName: Record<string, string> = { global: t.sources.global, local: t.sources.localModels };
  // one decimal here, to show how far apart the sources are
  const temp = (v: number | null | undefined) => fmt(v == null ? v : convertTemp(v, units.temp), '°');
  const wind = (v: number | null | undefined) => fmt(v == null ? v : convertWind(v, units.wind), ` ${WIND_LABEL[units.wind]}`);
  const nowIdx = currentHourIndex(consensus.hourly.map(h => h.time));
  const nowTime = consensus.hourly[nowIdx]?.time;
  const consNow = consensus.hourly[nowIdx];
  return (
    <section className="panel overflow-x-auto">
      <p className="panel-title">{t.sources.title}</p>
      <table className="w-full text-xs min-w-96">
        <thead>
          <tr className="text-slate-500 text-left">
            <th className="py-1 pr-2 font-normal">{t.sources.source}</th>
            <th className="py-1 pr-2 font-normal">{t.sources.status}</th>
            <th className="py-1 pr-2 font-normal">{t.sources.temp}</th>
            <th className="py-1 pr-2 font-normal">{t.sources.rain}</th>
            <th className="py-1 pr-2 font-normal">{t.sources.wind}</th>
          </tr>
        </thead>
        <tbody>
          {sources.map(s => {
            const p = s.hourly.find(h => h.time === nowTime);
            return (
              <tr key={s.sourceId} className="border-t border-slate-800">
                <td className="py-1.5 pr-2">
                  {SOURCE_LABELS[s.sourceId] ?? s.sourceName}
                  {s.local && (
                    <span
                      className="ml-1.5 text-[9px] uppercase tracking-wider text-emerald-300 border border-emerald-700 rounded-full px-1.5 py-px"
                      title={t.sources.localHint}
                    >
                      {t.sources.local}
                    </span>
                  )}
                </td>
                <td className="py-1.5 pr-2 text-emerald-400">● ok</td>
                <td className="py-1.5 pr-2 text-amber-300">{temp(p?.temperature)}</td>
                <td className="py-1.5 pr-2 text-sky-400">{fmt(p?.precipitation, ' mm')}</td>
                <td className="py-1.5 pr-2">{wind(p?.windSpeed)}</td>
              </tr>
            );
          })}
          {failed.map(f => (
            <tr key={f.id} className="border-t border-slate-800 text-slate-600">
              <td className="py-1.5 pr-2">{failedName[f.id] ?? f.name}</td>
              <td className="py-1.5 pr-2 text-rose-400">● {t.sources.error}</td>
              <td colSpan={3} className="py-1.5 pr-2">{t.sources.unavailable}</td>
            </tr>
          ))}
          <tr className="border-t-2 border-slate-700 font-bold">
            <td className="py-1.5 pr-2 text-sky-400">{t.sources.consensus}</td>
            <td className="py-1.5 pr-2" />
            <td className="py-1.5 pr-2 text-amber-300">{temp(consNow?.temperature)}</td>
            <td className="py-1.5 pr-2 text-sky-400">{fmt(consNow?.precipitation, ' mm')}</td>
            <td className="py-1.5 pr-2">{wind(consNow?.windSpeed)}</td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}
