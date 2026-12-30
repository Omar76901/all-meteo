import type { AlertSeverity, WeatherAlert } from '../domain/alerts';
import { useI18n } from '../state/i18n';
import { Icon } from './Icon';

const COLOUR: Record<AlertSeverity, string> = { yellow: 'var(--aqi-2)', orange: 'var(--aqi-3)', red: 'var(--aqi-4)' };

export function AlertsBanner({ alerts }: { alerts: WeatherAlert[] }) {
  const { t } = useI18n();
  if (alerts.length === 0) return null;
  return (
    <section className="alerts" aria-label={t.alerts.label}>
      {alerts.map(a => (
        <div key={a.id} className="alert" style={{ borderColor: COLOUR[a.severity] }}>
          <span style={{ color: COLOUR[a.severity] }}><Icon name="alert" /></span>
          <p><strong>{t.alerts.severity[a.severity]}: {a.title}</strong> {a.description} <span className="muted">({t.alerts.disclaimer})</span></p>
        </div>
      ))}
    </section>
  );
}
