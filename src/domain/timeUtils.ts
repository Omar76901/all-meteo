import { DEFAULT_LANG, LOCALE, type Lang } from '../i18n';

export function currentHourIndex(times: string[], now: Date = new Date()): number {
  let idx = 0;
  for (let i = 0; i < times.length; i++) {
    if (new Date(times[i]).getTime() <= now.getTime()) idx = i;
    else break;
  }
  return idx;
}

export function formatHour(iso: string, timezone: string | null, lang: Lang = DEFAULT_LANG): string {
  return new Intl.DateTimeFormat(LOCALE[lang], { hour: '2-digit', timeZone: timezone ?? undefined }).format(new Date(iso));
}

export function formatTime(iso: string, timezone: string | null, lang: Lang = DEFAULT_LANG): string {
  return new Intl.DateTimeFormat(LOCALE[lang], { hour: '2-digit', minute: '2-digit', timeZone: timezone ?? undefined }).format(new Date(iso));
}

export function formatDayHour(iso: string, timezone: string | null, lang: Lang = DEFAULT_LANG): string {
  return new Intl.DateTimeFormat(LOCALE[lang], {
    weekday: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
    timeZone: timezone ?? undefined,
  }).format(new Date(iso));
}

const partsFormatters = new Map<string, Intl.DateTimeFormat>();

/** Calendar day ("YYYY-MM-DD") and hour (0-23) in the given timezone. */
export function localParts(iso: string, timezone: string | null): { date: string; hour: number } {
  const key = timezone ?? '';
  let formatter = partsFormatters.get(key);
  if (!formatter) {
    // creating a formatter is slow and this runs for every hour of the week
    formatter = new Intl.DateTimeFormat('en-GB', {
      year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23', timeZone: timezone ?? undefined,
    });
    partsFormatters.set(key, formatter);
  }
  const p = Object.fromEntries(formatter.formatToParts(new Date(iso)).map(x => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) };
}

export function formatWeekday(dateStr: string, lang: Lang = DEFAULT_LANG): string {
  return new Intl.DateTimeFormat(LOCALE[lang], { weekday: 'short', day: 'numeric' }).format(new Date(`${dateStr}T12:00:00Z`));
}
