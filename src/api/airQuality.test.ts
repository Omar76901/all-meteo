import { describe, expect, test } from 'vitest';
import { aqiLevel, parseAirQuality, pollenLevel } from './airQuality';

const NOW = 1792922400_000;

describe('parseAirQuality', () => {
  test('current values, 24h peak and only the pollens present, highest first', () => {
    const aq = parseAirQuality({
      current: {
        european_aqi: 40, pm2_5: 14.9, pm10: 19.7, ozone: 51, nitrogen_dioxide: 15.1,
        alder_pollen: 0, birch_pollen: null, grass_pollen: 12.5, ragweed_pollen: 3,
      },
      hourly: {
        time: [NOW / 1000 - 7200, NOW / 1000, NOW / 1000 + 3600, NOW / 1000 + 30 * 3600],
        european_aqi: [99, 40, 55, 90],
      },
    }, NOW);
    expect(aq.aqi).toBe(40);
    expect(aq.maxAqi24h).toBe(55); // excludes past hours and those beyond 24h
    expect(aq.no2).toBe(15.1);
    expect(aq.pollen).toEqual([{ type: 'grass', value: 12.5 }, { type: 'ragweed', value: 3 }]);
  });
  test('outside Europe: no pollen, missing fields → null', () => {
    const aq = parseAirQuality({ current: { european_aqi: 61, birch_pollen: null } }, NOW);
    expect(aq.pollen).toEqual([]);
    expect(aq.pm10).toBeNull();
    expect(aq.maxAqi24h).toBeNull();
  });
});

describe('levels', () => {
  test('EAQI bands', () => {
    expect(aqiLevel(15).level).toBe('good');
    expect(aqiLevel(40).level).toBe('fair');
    expect(aqiLevel(75).level).toBe('poor');
    expect(aqiLevel(130).level).toBe('extremelyPoor');
  });
  test('pollen', () => {
    expect(pollenLevel(3).level).toBe('low');
    expect(pollenLevel(30).level).toBe('medium');
    expect(pollenLevel(80).level).toBe('high');
  });
});
