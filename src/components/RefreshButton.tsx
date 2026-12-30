import { useEffect, useState } from 'react';
import type { Messages } from '../i18n';
import { useI18n } from '../state/i18n';
import { Icon } from './Icon';

interface Props { updatedAt: Date | null; refreshing: boolean; onRefresh: () => void }

function ageLabel(updatedAt: Date, now: number, t: Messages): string {
  const min = Math.max(0, Math.floor((now - updatedAt.getTime()) / 60_000));
  if (min < 1) return t.refresh.justNow;
  return min < 60 ? t.refresh.minutesAgo(min) : t.refresh.hoursAgo(Math.floor(min / 60));
}

export function RefreshButton({ updatedAt, refreshing, onRefresh }: Props) {
  const { t } = useI18n();
  const [, tick] = useState(0);

  // only re-renders the label as time goes by
  useEffect(() => {
    const id = setInterval(() => tick(n => n + 1), 30_000);
    return () => clearInterval(id);
  }, []);

  return (
    <button onClick={onRefresh} disabled={refreshing} title={t.refresh.button} className="btn refresh">
      <Icon name="refresh" className={refreshing ? 'is-busy' : ''} />
      <span>{refreshing ? t.refresh.busy : updatedAt ? ageLabel(updatedAt, Date.now(), t) : t.refresh.button}</span>
    </button>
  );
}
