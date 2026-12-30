import type { HourlyPoint } from '../domain/types';
import { fmtWind } from '../domain/units';
import { useI18n } from '../state/i18n';
import { useUnits } from '../state/units';

const whole = (v: number | null, unit = '') => (v === null ? '–' : `${Math.round(v)}${unit}`);

export function CurrentStats({ current }: { current: HourlyPoint }) {
  const { t } = useI18n();
  const { units } = useUnits();
  const stats = [
    [t.current.humidity, whole(current.humidity, '%')],
    [t.current.rain, whole(current.precipitationProbability, '%')],
    [t.current.wind, fmtWind(current.windSpeed, units.wind)],
    [t.current.gusts, fmtWind(current.windGusts, units.wind)],
    [t.current.pressure, whole(current.pressure, ' hPa')],
    [t.current.uv, whole(current.uvIndex)],
  ];
  return (
    <dl className="stats">
      {stats.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
  );
}
