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

// one decimal here, to show how far apart the sources are
const fmt = (v: number | null | undefined, unit: string) => (v == null ? '–' : `${v.toFixed(1)}${unit}`);

export function SourcesTable({ sources, failed, consensus }: Props) {
  const { t } = useI18n();
  const { units } = useUnits();
  const failedName: Record<string, string> = { global: t.sources.global, local: t.sources.localModels };
  const temp = (v: number | null | undefined) => fmt(v == null ? v : convertTemp(v, units.temp), '°');
  const wind = (v: number | null | undefined) => fmt(v == null ? v : convertWind(v, units.wind), ` ${WIND_LABEL[units.wind]}`);
  const now = consensus.hourly[currentHourIndex(consensus.hourly.map(h => h.time))];
  return (
    <section className="wide">
      <h2>{t.sources.title}</h2>
      <table className="sources">
        <thead>
          <tr><th>{t.sources.source}</th><th>{t.sources.temp}</th><th>{t.sources.rain}</th><th>{t.sources.wind}</th></tr>
        </thead>
        <tbody>
          {sources.map(s => {
            const p = s.hourly.find(h => h.time === now?.time);
            return (
              <tr key={s.sourceId}>
                <td>
                  {SOURCE_LABELS[s.sourceId] ?? s.sourceName}{' '}
                  {s.local && <span className="source-local" title={t.sources.localHint}>{t.sources.local}</span>}
                </td>
                <td>{temp(p?.temperature)}</td><td>{fmt(p?.precipitation, ' mm')}</td><td>{wind(p?.windSpeed)}</td>
              </tr>
            );
          })}
          {failed.map(f => (
            <tr key={f.id} className="muted"><td>{failedName[f.id] ?? f.name}</td><td colSpan={3}>{t.sources.unavailable}</td></tr>
          ))}
        </tbody>
        <tfoot>
          <tr><td>{t.sources.consensus}</td><td>{temp(now?.temperature)}</td><td>{fmt(now?.precipitation, ' mm')}</td><td>{wind(now?.windSpeed)}</td></tr>
        </tfoot>
      </table>
    </section>
  );
}
