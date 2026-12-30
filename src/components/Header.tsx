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
import { Icon, type IconName } from './Icon';

interface Props { city: City | null; onSelectCity: (c: City) => void; actions?: ReactNode }

const next = <T,>(list: T[], current: T) => list[(list.indexOf(current) + 1) % list.length];

/** Two decimals ≈ 1 km. */
const roundCoord = (v: number) => Math.round(v * 100) / 100;

const THEME_ICON: Record<ThemeSetting, IconName> = { dark: 'moon', light: 'sun', auto: 'system' };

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

  const favorite = city !== null && isFavorite(city, favorites);

  return (
    <header className="header">
      <span className="logo">allMeteo</span>
      <CitySearch onSelect={onSelectCity} />
      <button onClick={locate} disabled={gpsBusy} aria-label={t.header.locate} title={t.header.locate} className="btn btn-icon">
        <Icon name="pin" className={gpsBusy ? 'is-busy' : ''} />
      </button>
      {city && (
        <button
          onClick={() => setFavorites(toggleFavorite(city))}
          aria-label={favorite ? t.header.removeFavorite : t.header.addFavorite}
          title={favorite ? t.header.removeFavorite : t.header.addFavorite}
          className={`btn btn-icon ${favorite ? 'is-favorite' : ''}`}
        >
          <Icon name="star" filled={favorite} />
        </button>
      )}
      <span className="header-gap" />
      {actions}
      <button onClick={() => setUnits({ ...units, temp: next(TEMP_UNITS, units.temp) })} aria-label={t.header.tempUnit(`°${units.temp}`)} className="btn header-unit">
        °{units.temp}
      </button>
      <button onClick={() => setUnits({ ...units, wind: next(WIND_UNITS, units.wind) })} aria-label={t.header.windUnit(WIND_LABEL[units.wind])} className="btn header-unit">
        {WIND_LABEL[units.wind]}
      </button>
      <button
        onClick={() => setSetting(next(THEME_SETTINGS, setting))}
        aria-label={t.header.theme(t.header.themes[setting])}
        title={t.header.theme(t.header.themes[setting])}
        className="btn btn-icon"
      >
        <Icon name={THEME_ICON[setting]} />
      </button>
      <div role="group" aria-label={t.header.language} className="segmented">
        {LANGS.map(l => <button key={l} onClick={() => setLang(l)} aria-pressed={l === lang}>{l}</button>)}
      </div>
      {favorites.length > 0 && (
        <div className="favorites">
          {favorites.map(f => <button key={`${f.lat},${f.lon}`} onClick={() => onSelectCity(f)} className="chip">{f.name}</button>)}
        </div>
      )}
      {gpsError && <p className="header-error" role="alert">{gpsError}</p>}
    </header>
  );
}
