import { useEffect, useMemo, useState } from 'react';
import { AirQualityCard } from './components/AirQualityCard';
import { AlertsBanner } from './components/AlertsBanner';
import { ChartsSection } from './components/ChartsSection';
import { CurrentCard } from './components/CurrentCard';
import { CurrentStats } from './components/CurrentStats';
import { DailyList } from './components/DailyList';
import { ForecastChart } from './components/ForecastChart';
import { Header } from './components/Header';
import { RadarMap } from './components/RadarMap';
import { RefreshButton } from './components/RefreshButton';
import { SourcesTable } from './components/SourcesTable';
import { deriveAlerts } from './domain/alerts';
import { currentHourIndex } from './domain/timeUtils';
import type { City } from './domain/types';
import { useI18n } from './state/i18n';
import { getLastCity, setLastCity } from './state/settings';
import { useUnits } from './state/units';
import { getUrlCity, setUrlCity } from './state/urlCity';
import { useWeather } from './state/useWeather';

export default function App() {
  // a link with the city in the URL wins over the last city used
  const [city, setCity] = useState<City | null>(() => getUrlCity() ?? getLastCity());
  const weather = useWeather(city);
  const { consensus } = weather;
  const { units } = useUnits();
  const { t, lang } = useI18n();

  const selectCity = (c: City) => { setCity(c); setLastCity(c); };

  useEffect(() => { if (city) setUrlCity(city); }, [city]);

  const nowIdx = consensus ? currentHourIndex(consensus.hourly.map(h => h.time)) : 0;
  const current = consensus?.hourly[nowIdx] ?? null;

  const alerts = useMemo(
    () => (consensus ? deriveAlerts(consensus.hourly.slice(nowIdx, nowIdx + 48), consensus.timezone, units, lang) : []),
    [consensus, nowIdx, units, lang],
  );

  return (
    <div className="page">
      <Header
        city={city}
        onSelectCity={selectCity}
        actions={city && (
          <RefreshButton updatedAt={weather.updatedAt} refreshing={weather.refreshing} onRefresh={weather.refresh} />
        )}
      />
      <main>
        {!city && <p className="notice">{t.app.start}</p>}
        {weather.status === 'loading' && <p className="notice" role="status">{t.app.loading}</p>}
        {weather.status === 'error' && !consensus && (
          <div className="notice" role="alert">
            <p>{t.errors[weather.error ?? 'unexpected']}</p>
            <button onClick={weather.refresh} className="btn">{t.app.retry}</button>
          </div>
        )}

        {consensus && current && city && (
          <>
            {weather.status === 'error' && (
              <p className="stale" role="alert">
                {t.app.refreshFailed} <button onClick={weather.refresh}>{t.app.retryInline}</button>
              </p>
            )}
            <AlertsBanner alerts={alerts} />
            <div className="top">
              <CurrentCard
                current={current}
                daily={consensus.daily}
                agreement={consensus.agreement}
                sourcesTotal={consensus.sourceIds.length + weather.failedSources.length}
                failedCount={weather.failedSources.length}
                cityName={city.name}
              />
              <ForecastChart hourly={consensus.hourly} daily={consensus.daily} startIdx={nowIdx} timezone={consensus.timezone} />
            </div>
            <CurrentStats current={current} />
            <div className="panels">
              <DailyList daily={consensus.daily} hourly={consensus.hourly} timezone={consensus.timezone} />
              <AirQualityCard lat={city.lat} lon={city.lon} timezone={consensus.timezone} refreshKey={weather.updatedAt?.getTime() ?? 0} />
              <ChartsSection hourly={consensus.hourly} startIdx={nowIdx} timezone={consensus.timezone} />
              <RadarMap lat={city.lat} lon={city.lon} timezone={consensus.timezone} />
              <SourcesTable sources={weather.sources} failed={weather.failedSources} consensus={consensus} />
            </div>
          </>
        )}
      </main>
    </div>
  );
}
