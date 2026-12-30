import type { Messages } from '../i18n';
import { fetchJson } from './http';

const POLLEN = [
  'alder', 'birch', 'grass', 'mugwort', 'olive', 'ragweed',
] as const;

export type PollenType = (typeof POLLEN)[number];
export type AqiLevel = keyof Messages['air']['levels'];
export type PollenLevel = keyof Messages['air']['pollenLevels'];

const CURRENT_VARS = ['european_aqi', 'pm2_5', 'pm10', 'ozone', 'nitrogen_dioxide', ...POLLEN.map(p => `${p}_pollen`)].join(',');

export interface AirQuality {
  aqi: number | null;                      // European index (EAQI)
  maxAqi24h: number | null;                // peak in the next 24 hours
  pm2_5: number | null;                    // µg/m³
  pm10: number | null;
  ozone: number | null;
  no2: number | null;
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
  const times = d.hourly?.time ?? [];
  const next24 = (d.hourly?.european_aqi ?? []).filter((x, i): x is number =>
    x !== null && times[i] * 1000 >= now - 3600_000 && times[i] * 1000 <= now + 24 * 3600_000);
  return {
    aqi: v('european_aqi'),
    maxAqi24h: next24.length ? Math.max(...next24) : null,
    pm2_5: v('pm2_5'),
    pm10: v('pm10'),
    ozone: v('ozone'),
    no2: v('nitrogen_dioxide'),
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

/** Bands of the European air quality index (EEA). */
export function aqiLevel(aqi: number): { level: AqiLevel; className: string } {
  if (aqi <= 20) return { level: 'good', className: 'text-emerald-400' };
  if (aqi <= 40) return { level: 'fair', className: 'text-lime-400' };
  if (aqi <= 60) return { level: 'moderate', className: 'text-amber-400' };
  if (aqi <= 80) return { level: 'poor', className: 'text-orange-400' };
  if (aqi <= 100) return { level: 'veryPoor', className: 'text-rose-400' };
  return { level: 'extremelyPoor', className: 'text-fuchsia-400' };
}

/** Indicative thresholds (grains/m³) shared by all pollens: enough to tell low/medium/high. */
export function pollenLevel(value: number): { level: PollenLevel; className: string } {
  if (value < 10) return { level: 'low', className: 'text-emerald-400' };
  if (value < 50) return { level: 'medium', className: 'text-amber-400' };
  return { level: 'high', className: 'text-rose-400' };
}
