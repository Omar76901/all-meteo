import { describe, expect, test } from 'vitest';
import { computeDayPhase, isNight, sceneFor, sunTimes } from './scene';
import type { DailyPoint, HourlyPoint } from './types';

const d = (h: number, m = 0) => new Date(Date.UTC(2026, 6, 15, h, m));

const day = (date: string): DailyPoint => ({
  date, tempMin: 15, tempMax: 25, precipitationSum: 0, precipitationProbability: 0, windSpeedMax: 10, weatherCode: 0,
  sunrise: `${date}T04:00:00.000Z`, sunset: `${date}T19:00:00.000Z`,
});
const hour = (over: Partial<HourlyPoint>): HourlyPoint => ({
  time: '2026-07-15T12:00:00.000Z', temperature: 20, apparentTemperature: 19, precipitation: 0, precipitationProbability: 0,
  windSpeed: 5, windGusts: 10, windDirection: 0, humidity: 50, pressure: 1013, uvIndex: 3, weatherCode: 0, ...over,
});

describe('computeDayPhase', () => {
  const sunrise = d(4, 40), sunset = d(19, 10);
  test('within 45min of sunrise → dawn', () => {
    expect(computeDayPhase(d(4, 20), sunrise, sunset)).toBe('dawn');
    expect(computeDayPhase(d(5, 20), sunrise, sunset)).toBe('dawn');
  });
  test('full daylight → day', () => expect(computeDayPhase(d(12), sunrise, sunset)).toBe('day'));
  test('within 45min of sunset → dusk', () => expect(computeDayPhase(d(19, 30), sunrise, sunset)).toBe('dusk'));
  test('night → night', () => expect(computeDayPhase(d(23), sunrise, sunset)).toBe('night'));
  test('without sunrise/sunset: 8-19 UTC day, otherwise night', () => {
    expect(computeDayPhase(d(12), null, null)).toBe('day');
    expect(computeDayPhase(d(2), null, null)).toBe('night');
  });
});

describe('sceneFor', () => {
  const daily = [day('2026-07-15'), day('2026-07-16')];
  test('the sun moves from sunrise to sunset', () => {
    expect(sceneFor(hour({}), daily, d(11, 30))).toEqual({ kind: 'clear', phase: 'day', sun: 0.5, feelsLike: 19 });
  });
  test('after dusk the next day counts, and it is night', () => {
    expect(sceneFor(hour({}), daily, d(22))).toMatchObject({ phase: 'night', sun: 0 });
  });
  test('strong gusts turn a dry sky into a windy scene, but never hide rain', () => {
    expect(sceneFor(hour({ windGusts: 60 }), daily, d(12)).kind).toBe('wind');
    expect(sceneFor(hour({ windGusts: 60, weatherCode: 61 }), daily, d(12)).kind).toBe('rain');
  });
  test('no daily data and no apparent temperature → still a scene', () => {
    expect(sceneFor(hour({ apparentTemperature: null }), [], d(12))).toEqual({ kind: 'clear', phase: 'day', sun: 0.5, feelsLike: 20 });
  });
});

describe('polar regions', () => {
  const at = (sunrise: string, sunset: string) => ({ ...day('2026-07-15'), sunrise, sunset });
  const darkDay = at('2026-07-15T00:00:00.000Z', '2026-07-15T00:00:00.000Z');
  const brightDay = at('2026-07-15T00:00:00.000Z', '2026-07-16T00:00:00.000Z');
  test('polar night: always night, even around midnight, and no sun times', () => {
    expect(sceneFor(hour({}), [darkDay], d(0, 10))).toMatchObject({ phase: 'night', sun: 0 });
    expect(isNight('2026-07-15T12:00:00.000Z', [darkDay])).toBe(true);
    expect(sunTimes(darkDay)).toEqual({ sunrise: null, sunset: null });
  });
  test('midnight sun: day, and no sun times', () => {
    expect(sceneFor(hour({}), [brightDay], d(22)).phase).toBe('day');
    expect(sunTimes(brightDay)).toEqual({ sunrise: null, sunset: null });
  });
  test('ordinary days keep their times', () => {
    expect(sunTimes(day('2026-07-15')).sunrise).toBe('2026-07-15T04:00:00.000Z');
  });
});

describe('isNight', () => {
  test('dark outside sunrise-sunset, always day when they are unknown', () => {
    const daily = [day('2026-07-15')];
    expect(isNight('2026-07-15T12:00:00.000Z', daily)).toBe(false);
    expect(isNight('2026-07-15T21:00:00.000Z', daily)).toBe(true);
    expect(isNight('2026-07-15T21:00:00.000Z', [{ ...daily[0], sunrise: null }])).toBe(false);
  });
});
