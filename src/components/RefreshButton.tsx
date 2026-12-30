import { useEffect, useState } from 'react';
import type { Messages } from '../i18n';
import { useI18n } from '../state/i18n';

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
    <button
      onClick={onRefresh}
      disabled={refreshing}
      title={t.refresh.button}
      className="px-3 py-2 rounded-lg border border-slate-700 bg-slate-900/80 text-sm hover:border-sky-500 disabled:opacity-60"
    >
      <span aria-hidden className={`inline-block mr-1.5 ${refreshing ? 'animate-spin motion-reduce:animate-none' : ''}`}>↻</span>
      {refreshing ? t.refresh.busy : updatedAt ? ageLabel(updatedAt, Date.now(), t) : t.refresh.button}
    </button>
  );
}
