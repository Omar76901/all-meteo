import type { Messages } from '../i18n';

export type WeatherCategory = 'clear' | 'cloudy' | 'fog' | 'rain' | 'snow' | 'storm';

export interface WeatherInfo {
  icon: string;
  category: WeatherCategory;
}

const W = (icon: string, category: WeatherCategory): WeatherInfo =>
  ({ icon, category });

type WmoCode = Exclude<keyof Messages['weather'], 'unknown'>;

const WMO: Record<WmoCode, WeatherInfo> = {
  0: W('☀️', 'clear'),
  1: W('🌤️', 'clear'),
  2: W('⛅', 'cloudy'),
  3: W('☁️', 'cloudy'),
  45: W('🌫️', 'fog'),
  48: W('🌫️', 'fog'),
  51: W('🌦️', 'rain'),
  53: W('🌦️', 'rain'),
  55: W('🌧️', 'rain'),
  56: W('🌧️', 'rain'),
  57: W('🌧️', 'rain'),
  61: W('🌧️', 'rain'),
  63: W('🌧️', 'rain'),
  65: W('🌧️', 'rain'),
  66: W('🌧️', 'rain'),
  67: W('🌧️', 'rain'),
  71: W('🌨️', 'snow'),
  73: W('🌨️', 'snow'),
  75: W('❄️', 'snow'),
  77: W('🌨️', 'snow'),
  80: W('🌦️', 'rain'),
  81: W('🌧️', 'rain'),
  82: W('⛈️', 'rain'),
  85: W('🌨️', 'snow'),
  86: W('❄️', 'snow'),
  95: W('⛈️', 'storm'),
  96: W('⛈️', 'storm'),
  99: W('⛈️', 'storm'),
};

const FALLBACK = W('🌥️', 'cloudy');

const isKnown = (code: number | null): code is WmoCode => code !== null && code in WMO;

export function getWeatherInfo(code: number | null): WeatherInfo {
  return isKnown(code) ? WMO[code] : FALLBACK;
}

export function describeWeather(code: number | null, t: Messages): string {
  return t.weather[isKnown(code) ? code : 'unknown'];
}
