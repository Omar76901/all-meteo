import { describe, expect, test } from 'vitest';
import { deriveAlerts } from './alerts';
import type { ConsensusHourlyPoint } from './consensus';

const hour = (i: number, over: Partial<ConsensusHourlyPoint>): ConsensusHourlyPoint => ({
  time: new Date(Date.UTC(2026, 6, 15, 10 + i)).toISOString(),
  temperature: 22, apparentTemperature: 22, precipitation: 0, precipitationProbability: 0,
  windSpeed: 10, windGusts: 15, windDirection: 180, humidity: 50, pressure: 1013,
  uvIndex: 3, weatherCode: 1, temperatureBySource: {}, temperatureSpread: 0.5, sourcesCount: 4,
  ...over,
});

const calm = Array.from({ length: 12 }, (_, i) => hour(i, {}));

describe('deriveAlerts', () => {
  test('calm conditions → no alerts', () => {
    expect(deriveAlerts(calm, 'Europe/Rome')).toEqual([]);
    expect(deriveAlerts([], 'Europe/Rome')).toEqual([]);
  });

  test('heat: 36° yellow, 38° orange, 41° red', () => {
    expect(deriveAlerts([hour(0, { temperature: 36 })], null)[0]).toMatchObject({ id: 'heat', severity: 'yellow' });
    expect(deriveAlerts([hour(0, { temperature: 38 })], null)[0]).toMatchObject({ id: 'heat', severity: 'orange' });
    expect(deriveAlerts([hour(0, { temperature: 41 })], null)[0]).toMatchObject({ id: 'heat', severity: 'red' });
  });

  test('frost: -6° yellow, -12° orange, -16° red', () => {
    expect(deriveAlerts([hour(0, { temperature: -6 })], null)[0]).toMatchObject({ id: 'frost', severity: 'yellow' });
    expect(deriveAlerts([hour(0, { temperature: -12 })], null)[0]).toMatchObject({ id: 'frost', severity: 'orange' });
    expect(deriveAlerts([hour(0, { temperature: -16 })], null)[0]).toMatchObject({ id: 'frost', severity: 'red' });
  });

  test('wind and gusts', () => {
    expect(deriveAlerts([hour(0, { windSpeed: 55 })], null)[0]).toMatchObject({ id: 'wind', severity: 'yellow' });
    expect(deriveAlerts([hour(0, { windSpeed: 75 })], null)[0]).toMatchObject({ id: 'wind', severity: 'orange' });
    expect(deriveAlerts([hour(0, { windGusts: 95 })], null)[0]).toMatchObject({ id: 'gusts', severity: 'orange' });
  });

  test('heavy rain from the hourly rate', () => {
    expect(deriveAlerts([hour(0, { precipitation: 7 })], null)[0]).toMatchObject({ id: 'rain', severity: 'yellow' });
    expect(deriveAlerts([hour(0, { precipitation: 31 })], null)[0]).toMatchObject({ id: 'rain', severity: 'red' });
  });

  test('thunderstorms from weatherCode: 95 yellow, 96/99 orange (hail)', () => {
    expect(deriveAlerts([hour(0, { weatherCode: 95 })], null)[0]).toMatchObject({ id: 'storm', severity: 'yellow' });
    expect(deriveAlerts([hour(0, { weatherCode: 99 })], null)[0]).toMatchObject({ id: 'storm', severity: 'orange' });
  });

  test('snow: 73 yellow, 75 orange', () => {
    expect(deriveAlerts([hour(0, { weatherCode: 73 })], null)[0]).toMatchObject({ id: 'snow', severity: 'yellow' });
    expect(deriveAlerts([hour(0, { weatherCode: 75 })], null)[0]).toMatchObject({ id: 'snow', severity: 'orange' });
  });

  test('UV: 8 yellow, 11 red', () => {
    expect(deriveAlerts([hour(0, { uvIndex: 8 })], null)[0]).toMatchObject({ id: 'uv', severity: 'yellow' });
    expect(deriveAlerts([hour(0, { uvIndex: 11 })], null)[0]).toMatchObject({ id: 'uv', severity: 'red' });
  });

  test('sorted by severity: red before yellow', () => {
    const alerts = deriveAlerts([hour(0, { temperature: 41, uvIndex: 8 })], null);
    expect(alerts.map(a => a.severity)).toEqual(['red', 'yellow']);
  });

  test('the description says when (day and time)', () => {
    const a = deriveAlerts([hour(5, { temperature: 36 })], 'Europe/Rome')[0];
    expect(a.description).toMatch(/Wed 15/);
    expect(a.description).toContain('36°');
  });

  test('title and description follow the language', () => {
    const [a] = deriveAlerts([hour(5, { temperature: 36 })], 'Europe/Rome', undefined, 'it');
    expect(a.title).toBe('Caldo intenso');
    expect(a.description).toMatch(/^fino a 36° · mer 15/);
  });

  test('null values are ignored without errors', () => {
    expect(deriveAlerts([hour(0, { temperature: null, windSpeed: null, windGusts: null, precipitation: null, uvIndex: null, weatherCode: null })], null)).toEqual([]);
  });
});

describe('deriveAlerts with other units', () => {
  test('thresholds on °C and km/h data, text in the chosen units', () => {
    const [heat] = deriveAlerts([hour(0, { temperature: 36 })], null, { temp: 'F', wind: 'kmh' });
    expect(heat.description).toMatch(/^up to 97°/);
    const [wind] = deriveAlerts([hour(0, { windSpeed: 54 })], null, { temp: 'C', wind: 'ms' });
    expect(wind).toMatchObject({ id: 'wind', severity: 'yellow' });
    expect(wind.description).toMatch(/^up to 15 m\/s/);
  });
});
