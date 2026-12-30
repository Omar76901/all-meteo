import { describe, expect, test } from 'vitest';
import { MESSAGES } from '../i18n';
import { describeWeather, getWeatherInfo } from './weatherCodes';

describe('getWeatherInfo', () => {
  test('known codes', () => {
    expect(getWeatherInfo(0)).toEqual({ icon: '☀️', category: 'clear' });
    expect(getWeatherInfo(3).category).toBe('cloudy');
    expect(getWeatherInfo(45).category).toBe('fog');
    expect(getWeatherInfo(61).category).toBe('rain');
    expect(getWeatherInfo(75).category).toBe('snow');
    expect(getWeatherInfo(95).category).toBe('storm');
  });
  test('description in the chosen language', () => {
    expect(describeWeather(0, MESSAGES.en)).toBe('Clear sky');
    expect(describeWeather(0, MESSAGES.it)).toBe('Sereno');
  });
  test('unknown or null code → cloudy fallback', () => {
    expect(describeWeather(999, MESSAGES.en)).toBe('Variable');
    expect(getWeatherInfo(null).category).toBe('cloudy');
  });
});
