import type { Messages } from '../i18n';

/** What the sky looks like: drives the icons, the scene and the daily vote. */
export type WeatherKind = 'clear' | 'partly' | 'cloudy' | 'fog' | 'rain' | 'snow' | 'storm';

type WmoCode = Exclude<keyof Messages['weather'], 'unknown'>;

const WMO: Record<WmoCode, WeatherKind> = {
  0: 'clear', 1: 'clear', 2: 'partly', 3: 'cloudy',
  45: 'fog', 48: 'fog',
  51: 'rain', 53: 'rain', 55: 'rain', 56: 'rain', 57: 'rain',
  61: 'rain', 63: 'rain', 65: 'rain', 66: 'rain', 67: 'rain',
  71: 'snow', 73: 'snow', 75: 'snow', 77: 'snow',
  80: 'rain', 81: 'rain', 82: 'rain', 85: 'snow', 86: 'snow',
  95: 'storm', 96: 'storm', 99: 'storm',
};

const isKnown = (code: number | null): code is WmoCode => code !== null && code in WMO;

export function weatherKind(code: number | null): WeatherKind {
  return isKnown(code) ? WMO[code] : 'cloudy';
}

export function describeWeather(code: number | null, t: Messages): string {
  return t.weather[isKnown(code) ? code : 'unknown'];
}
