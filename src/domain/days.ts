import { localParts } from './timeUtils';
import type { HourlyPoint } from './types';

const SLOT_HOURS = 3;
/** mm in one slot: below this it is noise, not rain worth mentioning. */
const WET_SLOT = 0.2;

export interface DaySlot {
  time: string;
  temperature: number | null;
  precipitation: number | null;
  weatherCode: number | null;
  past: boolean;
}

export interface DayDetail {
  slots: DaySlot[];
  /** Slot with the most precipitation among those still to come. */
  wettest: DaySlot | null;
  /** True only when precipitation is known and never significant. */
  dry: boolean;
  gusts: number | null;
  uv: number | null;
}

const known = (values: (number | null)[]) => values.filter((v): v is number => v !== null);
const maxOf = (values: (number | null)[]) => { const k = known(values); return k.length ? Math.max(...k) : null; };
const sumOf = (values: (number | null)[]) => { const k = known(values); return k.length ? k.reduce((a, b) => a + b, 0) : null; };

/** Hours grouped by calendar day in the city's timezone. */
export function groupByDay<P extends HourlyPoint>(hourly: P[], timezone: string | null): Map<string, P[]> {
  const days = new Map<string, P[]>();
  for (const h of hourly) {
    const { date } = localParts(h.time, timezone);
    const list = days.get(date);
    if (list) list.push(h);
    else days.set(date, [h]);
  }
  return days;
}

export function dayDetail(hours: HourlyPoint[], timezone: string | null, now: number = Date.now()): DayDetail {
  const bySlot = new Map<number, HourlyPoint[]>();
  for (const h of hours) {
    const slot = Math.floor(localParts(h.time, timezone).hour / SLOT_HOURS);
    bySlot.set(slot, [...(bySlot.get(slot) ?? []), h]);
  }
  const slots = [...bySlot.entries()].sort(([a], [b]) => a - b).map(([, group]): DaySlot => ({
    time: group[0].time,
    temperature: group[0].temperature,
    precipitation: sumOf(group.map(h => h.precipitation)),
    weatherCode: maxOf(group.map(h => h.weatherCode)), // the most severe of the slot
    past: Date.parse(group[group.length - 1].time) + 3600_000 <= now,
  }));
  const wet = slots.filter(s => (s.precipitation ?? 0) >= WET_SLOT);
  const wettest = wet.filter(s => !s.past)
    .reduce<DaySlot | null>((best, s) => (best === null || s.precipitation! > best.precipitation! ? s : best), null);
  return {
    slots,
    wettest,
    dry: wet.length === 0 && slots.some(s => s.precipitation !== null),
    gusts: maxOf(hours.map(h => h.windGusts)),
    uv: maxOf(hours.map(h => h.uvIndex)),
  };
}
