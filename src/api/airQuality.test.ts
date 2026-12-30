import { describe, expect, test } from 'vitest';
import { AQI_LEVELS, aqiBand, parseAirQuality, pollenLevel } from './airQuality';

const NOW = 1792922400_000;

describe('parseAirQuality', () => {
  test('current values, index per pollutant, next hours and only the pollens present, highest first', () => {
    const aq = parseAirQuality({
      current: {
        european_aqi: 40, pm2_5: 14.9, pm10: 19.7, ozone: 51, nitrogen_dioxide: 15.1, european_aqi_pm2_5: 40,
        alder_pollen: 0, birch_pollen: null, grass_pollen: 12.5, ragweed_pollen: 3,
      },
      hourly: {
        time: [NOW / 1000 - 7200, NOW / 1000, NOW / 1000 + 3600, NOW / 1000 + 30 * 3600],
        european_aqi: [99, 40, 55, 90],
      },
    }, NOW);
    expect(aq.aqi).toBe(40);
    // excludes past hours and those beyond 24h
    expect(aq.next24h).toEqual([{ time: new Date(NOW).toISOString(), aqi: 40 }, { time: new Date(NOW + 3600_000).toISOString(), aqi: 55 }]);
    expect(aq.pollutants).toEqual([
      { id: 'pm2_5', value: 14.9, index: 40 }, { id: 'pm10', value: 19.7, index: null },
      { id: 'no2', value: 15.1, index: null }, { id: 'ozone', value: 51, index: null },
    ]);
    expect(aq.pollen).toEqual([{ type: 'grass', value: 12.5 }, { type: 'ragweed', value: 3 }]);
  });
  test('outside Europe: no pollen, missing fields left out', () => {
    const aq = parseAirQuality({ current: { european_aqi: 61, birch_pollen: null } }, NOW);
    expect(aq.pollen).toEqual([]);
    expect(aq.pollutants).toEqual([]);
    expect(aq.next24h).toEqual([]);
  });
});

describe('levels', () => {
  test('EAQI bands', () => {
    expect(AQI_LEVELS[aqiBand(0)]).toBe('good');
    expect(AQI_LEVELS[aqiBand(20)]).toBe('good');
    expect(AQI_LEVELS[aqiBand(20.5)]).toBe('fair');
    expect(AQI_LEVELS[aqiBand(40)]).toBe('fair');
    expect(AQI_LEVELS[aqiBand(75)]).toBe('poor');
    expect(AQI_LEVELS[aqiBand(130)]).toBe('extremelyPoor');
  });
  test('pollen', () => {
    expect(pollenLevel(3)).toBe('low');
    expect(pollenLevel(30)).toBe('medium');
    expect(pollenLevel(80)).toBe('high');
  });
});
