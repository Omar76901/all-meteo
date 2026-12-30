import type { DailyPoint, HourlyPoint } from './types';
import { weatherKind, type WeatherKind } from './weatherCodes';

export type DayPhase = 'dawn' | 'day' | 'dusk' | 'night';
export type SceneKind = WeatherKind | 'wind';

export interface Scene {
  kind: SceneKind;
  phase: DayPhase;
  /** Progress of the sun from sunrise (0) to sunset (1). */
  sun: number;
  feelsLike: number | null;
}

const EDGE_MS = 45 * 60 * 1000;
/** km/h: above this the wind, not the clouds, is what you notice. */
const WINDY_GUSTS = 50;

export function computeDayPhase(now: Date, sunrise: Date | null, sunset: Date | null): DayPhase {
  if (!sunrise || !sunset) {
    const h = now.getUTCHours();
    return h >= 8 && h < 19 ? 'day' : 'night';
  }
  const t = now.getTime();
  if (Math.abs(t - sunrise.getTime()) <= EDGE_MS) return 'dawn';
  if (Math.abs(t - sunset.getTime()) <= EDGE_MS) return 'dusk';
  return t > sunrise.getTime() && t < sunset.getTime() ? 'day' : 'night';
}

/** Whether an hour is dark; without sunrise and sunset data every hour counts as day. */
export function isNight(time: string, daily: DailyPoint[]): boolean {
  const t = Date.parse(time);
  const known = daily.filter(d => d.sunrise && d.sunset);
  return known.length > 0 && !known.some(d => t >= Date.parse(d.sunrise!) && t < Date.parse(d.sunset!));
}

/**
 * Sun times worth showing. In the polar night the service answers with sunrise = sunset, in the
 * midnight sun with a 24-hour day: both would read "00:00".
 */
export function sunTimes(day: DailyPoint): { sunrise: string | null; sunset: string | null } {
  const { sunrise, sunset } = day;
  if (sunrise && sunset) {
    const length = Date.parse(sunset) - Date.parse(sunrise);
    if (length <= 0 || length >= 24 * 3600_000) return { sunrise: null, sunset: null };
  }
  return { sunrise, sunset };
}

export function sceneFor(current: HourlyPoint, daily: DailyPoint[], now: Date = new Date()): Scene {
  // a saved forecast may start from yesterday: take the first day whose dusk is not over yet
  const day = daily.find(d => d.sunset && now.getTime() <= Date.parse(d.sunset) + EDGE_MS);
  const sunrise = day?.sunrise ? new Date(day.sunrise) : null;
  const sunset = day?.sunset ? new Date(day.sunset) : null;
  const polarNight = sunrise !== null && sunset !== null && sunset <= sunrise;
  const progress = sunrise && sunset && !polarNight
    ? (now.getTime() - sunrise.getTime()) / (sunset.getTime() - sunrise.getTime())
    : polarNight ? 0 : 0.5;
  const kind = weatherKind(current.weatherCode);
  const windy = (current.windGusts ?? 0) >= WINDY_GUSTS && (kind === 'clear' || kind === 'partly' || kind === 'cloudy');
  return {
    kind: windy ? 'wind' : kind,
    phase: polarNight ? 'night' : computeDayPhase(now, sunrise, sunset),
    sun: Math.min(1, Math.max(0, progress)),
    feelsLike: current.apparentTemperature ?? current.temperature,
  };
}
