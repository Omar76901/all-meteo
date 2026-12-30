import { useState, type ReactNode } from 'react';
import { reverseGeocode } from '../api/geocoding';
import { LANGS } from '../i18n';
import type { City } from '../domain/types';
import { getFavorites, isFavorite, toggleFavorite } from '../state/settings';
import { TEMP_UNITS, WIND_LABEL, WIND_UNITS } from '../domain/units';
import { useI18n } from '../state/i18n';
import { THEME_SETTINGS, useTheme, type ThemeSetting } from '../state/theme';
import { useUnits } from '../state/units';
import { CitySearch } from './CitySearch';

interface Props { city: City | null; onSelectCity: (c: City) => void; actions?: ReactNode }

const next = <T,>(list: T[], current: T) => list[(list.indexOf(current) + 1) % list.length];

/** Two decimals ≈ 1 km. */
const roundCoord = (v: number) => Math.round(v * 100) / 100;

const THEME_ICON: Record<ThemeSetting, string> = { dark: '🌙', light: '☀️', auto: '🌓' };

export function Header({ city, onSelectCity, actions }: Props) {
  const { t, lang, setLang } = useI18n();
  const { units, setUnits } = useUnits();
  const { setting, setSetting } = useTheme();
  const [favorites, setFavorites] = useState<City[]>(getFavorites);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [gpsBusy, setGpsBusy] = useState(false);

  const locate = () => {
    if (!navigator.geolocation) { setGpsError(t.header.gpsUnsupported); return; }
    setGpsBusy(true);
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      async pos => {
        // ~1 km precision is enough for weather and does not expose the exact address
        // to external services or in the shareable URL
        const lat = roundCoord(pos.coords.latitude), lon = roundCoord(pos.coords.longitude);
        try {
          const found = await reverseGeocode(lat, lon, lang);
          onSelectCity({ ...found, name: found.name || t.header.currentPosition });
        } catch {
          onSelectCity({ name: t.header.currentPosition, lat, lon });
        } finally { setGpsBusy(false); }
      },
      () => { setGpsError(t.header.gpsDenied); setGpsBusy(false); },
      { timeout: 10000 },
    );
  };

  return (
    <header className="flex flex-col gap-2">
      <div className="flex items-center gap-2 flex-wrap">
        <h1 className="text-lg font-bold text-sky-400 tracking-tight">allMeteo</h1>
        <CitySearch onSelect={onSelectCity} />
        <button
          onClick={locate}
          disabled={gpsBusy}
          aria-label={t.header.locate}
          className="px-3 py-2 rounded-lg border border-slate-700 bg-slate-900/80 text-sm hover:border-sky-500 disabled:opacity-50"
        >
          {gpsBusy ? '…' : '📍'}
        </button>
        <button
          onClick={() => setUnits({ ...units, temp: next(TEMP_UNITS, units.temp) })}
          aria-label={t.header.tempUnit(`°${units.temp}`)}
          className="px-3 py-2 rounded-lg border border-slate-700 bg-slate-900/80 text-sm hover:border-sky-500"
        >
          °{units.temp}
        </button>
        <button
          onClick={() => setUnits({ ...units, wind: next(WIND_UNITS, units.wind) })}
          aria-label={t.header.windUnit(WIND_LABEL[units.wind])}
          className="px-3 py-2 rounded-lg border border-slate-700 bg-slate-900/80 text-sm hover:border-sky-500"
        >
          {WIND_LABEL[units.wind]}
        </button>
        <button
          onClick={() => setSetting(next(THEME_SETTINGS, setting))}
          aria-label={t.header.theme(t.header.themes[setting])}
          title={t.header.theme(t.header.themes[setting])}
          className="px-3 py-2 rounded-lg border border-slate-700 bg-slate-900/80 text-sm hover:border-sky-500"
        >
          {THEME_ICON[setting]}
        </button>
        <div role="group" aria-label={t.header.language} className="flex rounded-lg border border-slate-700 overflow-hidden text-sm">
          {LANGS.map(l => (
            <button
              key={l}
              onClick={() => setLang(l)}
              aria-pressed={l === lang}
              className={`px-3 py-2 uppercase ${l === lang ? 'bg-sky-500/20 text-sky-300' : 'bg-slate-900/80 hover:text-sky-400'}`}
            >
              {l}
            </button>
          ))}
        </div>
        {city && (
          <button
            onClick={() => setFavorites(toggleFavorite(city))}
            aria-label={isFavorite(city, favorites) ? t.header.removeFavorite : t.header.addFavorite}
            className="px-3 py-2 rounded-lg border border-slate-700 bg-slate-900/80 text-sm hover:border-amber-400"
          >
            {isFavorite(city, favorites) ? '⭐' : '☆'}
          </button>
        )}
        {actions}
      </div>
      {favorites.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {favorites.map(f => (
            <button
              key={`${f.lat},${f.lon}`}
              onClick={() => onSelectCity(f)}
              className="shrink-0 px-3 py-1 rounded-full border border-slate-700 bg-slate-900/60 text-xs hover:border-sky-500"
            >
              ⭐ {f.name}
            </button>
          ))}
        </div>
      )}
      {gpsError && <p className="text-xs text-rose-400">{gpsError}</p>}
    </header>
  );
}
