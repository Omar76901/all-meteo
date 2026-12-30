import { describe, expect, test } from 'vitest';
import { computeDayPhase, gradientFor } from './background';

const d = (h: number, m = 0) => new Date(Date.UTC(2026, 6, 15, h, m));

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

describe('gradientFor', () => {
  test('always returns a linear-gradient', () => {
    for (const cat of ['clear', 'cloudy', 'fog', 'rain', 'snow', 'storm'] as const)
      for (const ph of ['dawn', 'day', 'dusk', 'night'] as const)
        expect(gradientFor(cat, ph)).toMatch(/^linear-gradient\(/);
  });
  test('clear day ≠ rainy night', () => {
    expect(gradientFor('clear', 'day')).not.toBe(gradientFor('rain', 'night'));
  });
});
