import { describe, expect, test } from 'vitest';
import { MESSAGES } from '../i18n';
import { describeWeather, weatherKind } from './weatherCodes';

describe('weatherCodes', () => {
  test('known codes', () => {
    expect([0, 1, 2, 3, 45, 61, 75, 82, 95].map(weatherKind))
      .toEqual(['clear', 'clear', 'partly', 'cloudy', 'fog', 'rain', 'snow', 'rain', 'storm']);
  });
  test('description in the chosen language', () => {
    expect(describeWeather(0, MESSAGES.en)).toBe('Clear sky');
    expect(describeWeather(0, MESSAGES.it)).toBe('Sereno');
  });
  test('unknown or null code → cloudy fallback', () => {
    expect(weatherKind(999)).toBe('cloudy');
    expect(weatherKind(null)).toBe('cloudy');
    expect(describeWeather(999, MESSAGES.en)).toBe('Variable');
  });
});
