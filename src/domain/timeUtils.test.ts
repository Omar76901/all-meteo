import { describe, expect, test } from 'vitest';
import { currentHourIndex, formatDayHour, formatHour, formatWeekday } from './timeUtils';

describe('timeUtils', () => {
  test('currentHourIndex: latest past hour', () => {
    const times = ['2026-07-15T10:00:00.000Z', '2026-07-15T11:00:00.000Z', '2026-07-15T12:00:00.000Z'];
    expect(currentHourIndex(times, new Date('2026-07-15T11:30:00Z'))).toBe(1);
    expect(currentHourIndex(times, new Date('2026-07-15T09:00:00Z'))).toBe(0);
    expect(currentHourIndex(times, new Date('2026-07-16T00:00:00Z'))).toBe(2);
  });
  test('formatHour respects the timezone', () => {
    expect(formatHour('2026-07-15T12:00:00.000Z', 'Europe/Rome')).toBe('14');
  });
  test('formatWeekday follows the language, English by default', () => {
    expect(formatWeekday('2026-07-15')).toMatch(/^Wed/);
    expect(formatWeekday('2026-07-15', 'it')).toMatch(/^mer/);
  });
  test('formatDayHour shows day and time in the timezone', () => {
    const s = formatDayHour('2026-07-15T22:30:00.000Z', 'Europe/Rome');
    expect(s).toMatch(/Thu/); // 00:30 on Thursday 16 in Rome
    expect(s).toContain('16');
    expect(s).toContain('00');
  });
});
