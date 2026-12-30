import { describe, expect, test } from 'vitest';
import {
  LOCAL_WEIGHT, buildConsensus, circularMeanDirection, daylightCode, median, mode,
  weightedCircularMean, weightedMedian, weightedMode,
} from './consensus';
import type { HourlyPoint, SourceForecast } from './types';

const hour = (time: string, over: Partial<HourlyPoint>): HourlyPoint => ({
  time, temperature: null, apparentTemperature: null, precipitation: null,
  precipitationProbability: null, windSpeed: null, windGusts: null, windDirection: null,
  humidity: null, pressure: null, uvIndex: null, weatherCode: null, ...over,
});

const src = (sourceId: string, hourly: HourlyPoint[], daily: SourceForecast['daily'] = []): SourceForecast =>
  ({ sourceId, sourceName: sourceId, timezone: 'Europe/Rome', hourly, daily });

const T0 = '2026-07-15T12:00:00.000Z';
const T1 = '2026-07-15T13:00:00.000Z';

describe('median / mode / circularMeanDirection', () => {
  test('odd and even median', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([1, 2, 3, 4])).toBe(2.5);
    expect(median([])).toBeNull();
  });
  test('mode with a tie → highest value', () => {
    expect(mode([2, 2, 61, 61])).toBe(61);
    expect(mode([0, 0, 3])).toBe(0);
    expect(mode([])).toBeNull();
  });
  test('circular direction: 350° and 10° → 0°, not 180°', () => {
    expect(circularMeanDirection([350, 10])!).toBeCloseTo(0, 5);
    expect(circularMeanDirection([90, 180])!).toBeCloseTo(135, 5);
    expect(circularMeanDirection([])).toBeNull();
  });
});

describe('weighted versions', () => {
  const w = (value: number, weight: number) => ({ value, weight });
  test('weightedMedian: weight shifts the median towards the heavier source', () => {
    expect(weightedMedian([w(10, 1), w(20, 1), w(30, 2)])).toBe(25); // 10 | 20 | 30 30
    expect(weightedMedian([w(10, 1), w(20, 1), w(30, 3)])).toBe(30);
    expect(weightedMedian([w(5, 2)])).toBe(5);
    expect(weightedMedian([])).toBeNull();
  });
  test('weightedMode: total weight wins, not the number of sources', () => {
    expect(weightedMode([w(0, 1), w(0, 1), w(61, 3)])).toBe(61);
    expect(weightedMode([w(0, 2), w(61, 2)])).toBe(61); // tie → the most severe
  });
  test('weightedCircularMean: leans towards the heavier direction', () => {
    expect(weightedCircularMean([w(0, 1), w(90, 1)])!).toBeCloseTo(45, 5);
    expect(weightedCircularMean([w(0, 1), w(90, 3)])!).toBeGreaterThan(70);
  });
});

describe('daylightCode', () => {
  const sunrise = '2026-07-15T04:00:00.000Z', sunset = '2026-07-15T19:00:00.000Z';
  const at = (h: number, weatherCode: number | null) => hour(new Date(Date.UTC(2026, 6, 15, h)).toISOString(), { weatherCode });
  test('snow at night does not label a cloudy day', () => {
    expect(daylightCode([at(8, 3), at(12, 3), at(16, 2), at(22, 71), at(23, 73)], sunrise, sunset)).toBe(3);
  });
  test('different intensities of rain add up against a single cloudy code', () => {
    expect(daylightCode([at(8, 3), at(9, 3), at(10, 61), at(11, 63), at(12, 61)], sunrise, sunset)).toBe(61);
  });
  test('tie → the more severe kind', () => {
    expect(daylightCode([at(8, 0), at(9, 61)], sunrise, sunset)).toBe(61);
  });
  test('nothing to vote on → null', () => {
    expect(daylightCode([at(8, null), at(23, 61)], sunrise, sunset)).toBeNull();
    expect(daylightCode([at(8, 61)], null, sunset)).toBeNull();
  });
});

describe('buildConsensus', () => {
  test('the daily condition comes from daylight hours, or from the sources when there are none', () => {
    const daily = [{
      date: '2026-07-15', tempMin: 0, tempMax: 9, precipitationSum: 0.4, precipitationProbability: 40, windSpeedMax: 10,
      weatherCode: 71, sunrise: '2026-07-15T04:00:00.000Z', sunset: '2026-07-15T19:00:00.000Z',
    }];
    expect(buildConsensus([src('a', [hour(T0, { weatherCode: 3 }), hour('2026-07-15T22:00:00.000Z', { weatherCode: 71 })], daily)])!.daily[0].weatherCode).toBe(3);
    expect(buildConsensus([src('a', [], daily)])!.daily[0].weatherCode).toBe(71);
  });
  test('hourly median aligned on the timestamp, spread and source count', () => {
    const c = buildConsensus([
      src('a', [hour(T0, { temperature: 20, weatherCode: 0 })]),
      src('b', [hour(T0, { temperature: 22, weatherCode: 61 }), hour(T1, { temperature: 21 })]),
      src('c', [hour(T0, { temperature: 24, weatherCode: 61 })]),
    ])!;
    expect(c.hourly).toHaveLength(2);
    const p0 = c.hourly[0];
    expect(p0.time).toBe(T0);
    expect(p0.temperature).toBe(22);
    expect(p0.temperatureSpread).toBe(4);
    expect(p0.sourcesCount).toBe(3);
    expect(p0.weatherCode).toBe(61); // mode
    expect(p0.temperatureBySource).toEqual({ a: 20, b: 22, c: 24 });
    expect(c.hourly[1].temperatureBySource).toEqual({ a: null, b: 21, c: null });
    expect(c.hourly[1].sourcesCount).toBe(1);
  });
  test('null values are ignored in the median', () => {
    const c = buildConsensus([
      src('a', [hour(T0, { temperature: null, humidity: 50 })]),
      src('b', [hour(T0, { temperature: 30, humidity: 60 })]),
    ])!;
    expect(c.hourly[0].temperature).toBe(30);
    expect(c.hourly[0].humidity).toBe(55);
  });
  test('daily: median across the sources providing it; sunrise from the first available', () => {
    const daily = (tempMax: number) => [{
      date: '2026-07-15', tempMin: 15, tempMax, precipitationSum: 1,
      precipitationProbability: 40, windSpeedMax: 20, weatherCode: 2,
      sunrise: '2026-07-15T03:40:00.000Z', sunset: '2026-07-15T19:10:00.000Z',
    }];
    const c = buildConsensus([
      src('a', [], daily(24)), src('b', [], daily(26)), src('met', []), // met without daily
    ])!;
    expect(c.daily).toHaveLength(1);
    expect(c.daily[0].tempMax).toBe(25);
    expect(c.daily[0].sunrise).toBe('2026-07-15T03:40:00.000Z');
  });
  test('agreement: mean spread <1.5 high, <3 medium, otherwise low', () => {
    const mk = (t1: number, t2: number) => buildConsensus([
      src('a', [hour(T0, { temperature: t1 })]), src('b', [hour(T0, { temperature: t2 })]),
    ])!.agreement;
    expect(mk(20, 21)).toBe('high');
    expect(mk(20, 22.5)).toBe('medium');
    expect(mk(18, 25)).toBe('low');
  });
  test('agreement with a single source (spread not computable) → low, not high', () => {
    const c = buildConsensus([src('a', [hour(T0, { temperature: 20 })])])!;
    expect(c.agreement).toBe('low');
  });
  test(`local models weigh ${LOCAL_WEIGHT}x on hourly and daily, only where they cover`, () => {
    const daily = (tempMax: number) => [{
      date: '2026-07-15', tempMin: 15, tempMax, precipitationSum: 0,
      precipitationProbability: null, windSpeedMax: 10, weatherCode: 0, sunrise: null, sunset: null,
    }];
    const local = { ...src('loc', [hour(T0, { temperature: 26 })], daily(30)), local: true };
    const c = buildConsensus([
      src('a', [hour(T0, { temperature: 20 }), hour(T1, { temperature: 20 })], daily(24)),
      src('b', [hour(T0, { temperature: 22 }), hour(T1, { temperature: 22 })], daily(25)),
      local,
    ])!;
    // T0: 20 | 22 | 26 26 → weighted median 24 (22 without weights)
    expect(c.hourly[0].temperature).toBe(24);
    // T1: the local model is beyond its horizon → global models only
    expect(c.hourly[1].temperature).toBe(21);
    expect(c.hourly[1].temperatureBySource.loc).toBeNull();
    // daily: 24 | 25 | 30 30 → 27.5
    expect(c.daily[0].tempMax).toBe(27.5);
  });
  test('empty list → null; sourceIds and timezone propagated', () => {
    expect(buildConsensus([])).toBeNull();
    const c = buildConsensus([src('a', [hour(T0, { temperature: 20 })])])!;
    expect(c.sourceIds).toEqual(['a']);
    expect(c.timezone).toBe('Europe/Rome');
  });
});
