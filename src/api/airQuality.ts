import type { Messages } from '../i18n';
import { fetchJson } from './http';

const POLLEN = [
  'alder', 'birch', 'grass', 'mugwort', 'olive', 'ragweed',
] as const;

/** Our id → name of the Open-Meteo variable. */
const POLLUTANTS = {
  pm2_5: 'pm2_5', pm10: 'pm10', no2: 'nitrogen_dioxide', ozone: 'ozone',
} as const;

export type PollenType = (typeof POLLEN)[number];
export type PollutantId = keyof typeof POLLUTANTS;
export type AqiLevel = keyof Messages['air']['levels'];
export type PollenLevel = keyof Messages['air']['pollenLevels'];

const CURRENT_VARS = [
  'european_aqi',
  ...Object.values(POLLUTANTS).flatMap(v => [v, `european_aqi_${v}`]),
  ...POLLEN.map(p => `${p}_pollen`),
].join(',');

export interface AirQuality {
  aqi: number | null;                      // European index (EAQI)
  next24h: { time: string; aqi: number }[]; // hourly index from the current hour
  /** Concentration in µg/m³ and the index of that pollutant alone. */
  pollutants: { id: PollutantId; value: number; index: number | null }[];
  /** Only the pollens present; empty out of season or outside Europe (not covered by the model). */
  pollen: { type: PollenType; value: number }[];
}

interface AQResponse {
  current?: Record<string, number | null>;
  hourly?: { time?: number[]; european_aqi?: (number | null)[] };
}

export function parseAirQuality(data: unknown, now = Date.now()): AirQuality {
  const d = data as AQResponse;
  const c = d.current ?? {};
  const v = (k: string) => (typeof c[k] === 'number' ? c[k] : null);
  const indexes = d.hourly?.european_aqi ?? [];
  return {
    aqi: v('european_aqi'),
    next24h: (d.hourly?.time ?? []).flatMap((sec, i) => {
      const t = sec * 1000, aqi = indexes[i];
      return typeof aqi === 'number' && t > now - 3600_000 && t <= now + 23 * 3600_000
        ? [{ time: new Date(t).toISOString(), aqi }] : [];
    }),
    pollutants: (Object.entries(POLLUTANTS) as [PollutantId, string][]).flatMap(([id, name]) => {
      const value = v(name);
      return value === null ? [] : [{ id, value, index: v(`european_aqi_${name}`) }];
    }),
    pollen: POLLEN
      .map(type => ({ type, value: v(`${type}_pollen`) }))
      .filter((p): p is { type: PollenType; value: number } => p.value !== null && p.value >= 1)
      .sort((a, b) => b.value - a.value),
  };
}

export async function fetchAirQuality(lat: number, lon: number): Promise<AirQuality> {
  return parseAirQuality(await fetchJson(
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}` +
    `&current=${CURRENT_VARS}&hourly=european_aqi&forecast_days=2&timeformat=unixtime`,
  ));
}

/** Bands of the European air quality index (EEA), from the cleanest. */
export const AQI_LEVELS: AqiLevel[] = ['good', 'fair', 'moderate', 'poor', 'veryPoor', 'extremelyPoor'];

/** Position in AQI_LEVELS: each band is 20 points wide, the last one is open. */
export function aqiBand(aqi: number): number {
  return Math.min(AQI_LEVELS.length - 1, Math.max(0, Math.ceil(aqi / 20) - 1));
}

/** Indicative thresholds (grains/m³) shared by all pollens: enough to tell low/medium/high. */
export function pollenLevel(value: number): PollenLevel {
  return value < 10 ? 'low' : value < 50 ? 'medium' : 'high';
}
