import { describe, expect, test } from 'vitest';
import { dayDetail, groupByDay } from './days';
import type { HourlyPoint } from './types';

/** Hour of 15 July 2026 in Rome (UTC+2). */
const hour = (h: number, over: Partial<HourlyPoint> = {}): HourlyPoint => ({
  time: new Date(Date.UTC(2026, 6, 15, h - 2)).toISOString(), temperature: h, apparentTemperature: null, precipitation: 0,
  precipitationProbability: null, windSpeed: null, windGusts: null, windDirection: null, humidity: null, pressure: null,
  uvIndex: null, weatherCode: 0, ...over,
});
const at = (h: number) => Date.UTC(2026, 6, 15, h - 2);
const ROME = 'Europe/Rome';

describe('groupByDay', () => {
  test('days start at local midnight, not at UTC midnight', () => {
    const days = groupByDay([hour(-1), hour(0), hour(23), hour(24)], ROME);
    expect([...days.keys()]).toEqual(['2026-07-14', '2026-07-15', '2026-07-16']);
    expect(days.get('2026-07-15')).toHaveLength(2);
  });
});

describe('dayDetail', () => {
  test('3-hour slots: first temperature, total rain, most severe sky, past ones flagged', () => {
    const hours = Array.from({ length: 24 }, (_, h) => hour(h, h === 13 ? { precipitation: 1.5, weatherCode: 63 } : h === 14 ? { precipitation: 0.5, weatherCode: 61 } : {}));
    const { slots, wettest, dry } = dayDetail(hours, ROME, at(9));
    expect(slots).toHaveLength(8);
    expect(slots[4]).toMatchObject({ temperature: 12, precipitation: 2, weatherCode: 63, past: false });
    expect(slots.map(s => s.past)).toEqual([true, true, true, false, false, false, false, false]);
    expect(wettest).toBe(slots[4]);
    expect(dry).toBe(false);
  });
  test('rain already fallen is not announced, but the day is not dry either', () => {
    const { wettest, dry } = dayDetail([hour(3, { precipitation: 4 }), hour(20)], ROME, at(12));
    expect(wettest).toBeNull();
    expect(dry).toBe(false);
  });
  test('no data is not the same as no rain', () => {
    expect(dayDetail([hour(10, { precipitation: null })], ROME, at(0)).dry).toBe(false);
    expect(dayDetail([hour(10)], ROME, at(0)).dry).toBe(true);
    expect(dayDetail([], ROME)).toEqual({ slots: [], wettest: null, dry: false, gusts: null, uv: null });
  });
  test('highest gusts and UV of the day', () => {
    expect(dayDetail([hour(10, { windGusts: 30, uvIndex: 2 }), hour(13, { windGusts: 55, uvIndex: 7 })], ROME, at(0)))
      .toMatchObject({ gusts: 55, uv: 7 });
  });
});
