/** Data always stays in °C and km/h: conversion happens only for display. */
export type TempUnit = 'C' | 'F';
export type WindUnit = 'kmh' | 'ms' | 'kn' | 'mph';

export interface Units { temp: TempUnit; wind: WindUnit }

export const DEFAULT_UNITS: Units = { temp: 'C', wind: 'kmh' };

export const TEMP_UNITS: TempUnit[] = ['C', 'F'];
export const WIND_UNITS: WindUnit[] = ['kmh', 'ms', 'kn', 'mph'];

const WIND_FACTOR: Record<WindUnit, number> = { kmh: 1, ms: 1 / 3.6, kn: 1 / 1.852, mph: 1 / 1.609344 };
export const WIND_LABEL: Record<WindUnit, string> = { kmh: 'km/h', ms: 'm/s', kn: 'kn', mph: 'mph' };

export const convertTemp = (c: number, u: TempUnit) => (u === 'F' ? c * 9 / 5 + 32 : c);
/** For temperature differences (e.g. spread between sources) the offset must not be added. */
export const convertTempDelta = (c: number, u: TempUnit) => (u === 'F' ? c * 9 / 5 : c);
export const convertWind = (kmh: number, u: WindUnit) => kmh * WIND_FACTOR[u];

/** "21°", or "–" when the value is missing. */
export function fmtTemp(c: number | null | undefined, u: TempUnit): string {
  return c == null ? '–' : `${Math.round(convertTemp(c, u))}°`;
}

/** "12 km/h"; one decimal in m/s, otherwise light winds all become 1 or 2. */
export function fmtWind(kmh: number | null | undefined, u: WindUnit, withUnit = true): string {
  if (kmh == null) return '–';
  const v = convertWind(kmh, u);
  const n = u === 'ms' ? (Math.round(v * 10) / 10).toString() : Math.round(v).toString();
  return withUnit ? `${n} ${WIND_LABEL[u]}` : n;
}

/** "0.4 mm", "12 mm": one decimal only where it matters. */
export function fmtMm(mm: number | null | undefined): string {
  if (mm == null) return '–';
  return `${mm >= 10 ? Math.round(mm) : Math.round(mm * 10) / 10} mm`;
}

export function parseUnits(raw: unknown): Units {
  const r = (raw ?? {}) as Partial<Units>;
  return {
    temp: TEMP_UNITS.includes(r.temp as TempUnit) ? r.temp! : DEFAULT_UNITS.temp,
    wind: WIND_UNITS.includes(r.wind as WindUnit) ? r.wind! : DEFAULT_UNITS.wind,
  };
}
