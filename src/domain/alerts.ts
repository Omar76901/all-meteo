import { DEFAULT_LANG, MESSAGES, type Lang } from '../i18n';
import type { ConsensusHourlyPoint } from './consensus';
import { formatDayHour } from './timeUtils';
import { DEFAULT_UNITS, fmtTemp, fmtWind, type Units } from './units';

export type AlertSeverity = 'yellow' | 'orange' | 'red';

export interface WeatherAlert {
  id: string;
  severity: AlertSeverity;
  icon: string;
  title: string;
  description: string;
}

const SEVERITY_RANK: Record<AlertSeverity, number> = { red: 0, orange: 1, yellow: 2 };

function grade(value: number, yellow: number, orange: number, red: number): AlertSeverity | null {
  if (value >= red) return 'red';
  if (value >= orange) return 'orange';
  if (value >= yellow) return 'yellow';
  return null;
}

interface Peak { value: number; time: string }

function peakBy(points: ConsensusHourlyPoint[], select: (h: ConsensusHourlyPoint) => number | null): Peak | null {
  let best: Peak | null = null;
  for (const h of points) {
    const v = select(h);
    if (v !== null && (best === null || v > best.value)) best = { value: v, time: h.time };
  }
  return best;
}

const STORM_ORANGE = new Set([96, 99]);
const STORM_YELLOW = new Set([95]);
const SNOW_ORANGE = new Set([75, 86]);
const SNOW_YELLOW = new Set([71, 73, 77, 85]);

/** Alerts derived from the multi-source consensus for the coming hours (not official warnings). */
export function deriveAlerts(
  hourly: ConsensusHourlyPoint[], timezone: string | null, units: Units = DEFAULT_UNITS, lang: Lang = DEFAULT_LANG,
): WeatherAlert[] {
  const window = hourly.slice(0, 48);
  if (window.length === 0) return [];
  const alerts: WeatherAlert[] = [];
  const t = MESSAGES[lang].alerts;
  const when = (time: string) => formatDayHour(time, timezone, lang);

  const push = (id: string, severity: AlertSeverity | null, icon: string, title: string, description: string) => {
    if (severity) alerts.push({ id, severity, icon, title, description });
  };

  const heat = peakBy(window, h => h.temperature);
  if (heat) push('heat', grade(heat.value, 35, 37, 40), '🥵', t.titles.heat,
    `${t.upTo} ${fmtTemp(heat.value, units.temp)} · ${when(heat.time)}`);

  const cold = peakBy(window, h => (h.temperature === null ? null : -h.temperature));
  if (cold) push('frost', grade(cold.value, 5, 10, 15), '🥶', t.titles.frost,
    `${t.upTo} ${fmtTemp(-cold.value, units.temp)} · ${when(cold.time)}`);

  const wind = peakBy(window, h => h.windSpeed);
  if (wind) push('wind', grade(wind.value, 50, 70, 90), '💨', t.titles.wind,
    `${t.upTo} ${fmtWind(wind.value, units.wind)} · ${when(wind.time)}`);

  const gusts = peakBy(window, h => h.windGusts);
  if (gusts) push('gusts', grade(gusts.value, 70, 90, 110), '🌬️', t.titles.gusts,
    `${t.upTo} ${fmtWind(gusts.value, units.wind)} · ${when(gusts.time)}`);

  const rain = peakBy(window, h => h.precipitation);
  if (rain) push('rain', grade(rain.value, 6, 15, 30), '🌧️', t.titles.rain,
    `${t.upTo} ${Math.round(rain.value)} mm/h · ${when(rain.time)}`);

  const stormOrange = window.find(h => h.weatherCode !== null && STORM_ORANGE.has(h.weatherCode));
  const stormYellow = window.find(h => h.weatherCode !== null && STORM_YELLOW.has(h.weatherCode));
  if (stormOrange) push('storm', 'orange', '⛈️', t.titles.hail, `${t.expected} ${when(stormOrange.time)}`);
  else if (stormYellow) push('storm', 'yellow', '⛈️', t.titles.storm, `${t.expected} ${when(stormYellow.time)}`);

  const snowOrange = window.find(h => h.weatherCode !== null && SNOW_ORANGE.has(h.weatherCode));
  const snowYellow = window.find(h => h.weatherCode !== null && SNOW_YELLOW.has(h.weatherCode));
  if (snowOrange) push('snow', 'orange', '❄️', t.titles.heavySnow, `${t.expected} ${when(snowOrange.time)}`);
  else if (snowYellow) push('snow', 'yellow', '❄️', t.titles.snow, `${t.expected} ${when(snowYellow.time)}`);

  const uv = peakBy(window, h => h.uvIndex);
  if (uv) push('uv', grade(uv.value, 8, 10, 11), '🔆', t.titles.uv,
    `${t.index} ${Math.round(uv.value)} · ${when(uv.time)}`);

  return alerts.sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]);
}
