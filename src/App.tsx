import { useEffect, useMemo, useState } from 'react';
import { AirQualityCard } from './components/AirQualityCard';
import { AlertsBanner } from './components/AlertsBanner';
import { ChartsSection } from './components/ChartsSection';
import { CurrentCard } from './components/CurrentCard';
import { DailyList } from './components/DailyList';
import { Header } from './components/Header';
import { HourlyStrip } from './components/HourlyStrip';
import { RadarMap } from './components/RadarMap';
import { RefreshButton } from './components/RefreshButton';
import { SourcesTable } from './components/SourcesTable';
import { deriveAlerts } from './domain/alerts';
import { computeDayPhase, gradientFor } from './domain/background';
import { currentHourIndex } from './domain/timeUtils';
import type { City } from './domain/types';
import { getWeatherInfo } from './domain/weatherCodes';
import { useI18n } from './state/i18n';
import { getLastCity, setLastCity } from './state/settings';
import { useTheme } from './state/theme';
import { useUnits } from './state/units';
import { getUrlCity, setUrlCity } from './state/urlCity';
import { useWeather } from './state/useWeather';

export default function App() {
  // a link with the city in the URL wins over the last city used
  const [city, setCity] = useState<City | null>(() => getUrlCity() ?? getLastCity());
  const weather = useWeather(city);
  const { consensus } = weather;
  const { units } = useUnits();
  const { theme } = useTheme();
  const { t, lang } = useI18n();

  const selectCity = (c: City) => { setCity(c); setLastCity(c); };

  useEffect(() => { if (city) setUrlCity(city); }, [city]);

  const nowIdx = consensus ? currentHourIndex(consensus.hourly.map(h => h.time)) : 0;
  const current = consensus?.hourly[nowIdx] ?? null;

  const background = useMemo(() => {
    const category = getWeatherInfo(current?.weatherCode ?? null).category;
    const today = consensus?.daily[0];
    const phase = computeDayPhase(
      new Date(),
      today?.sunrise ? new Date(today.sunrise) : null,
      today?.sunset ? new Date(today.sunset) : null,
    );
    const gradient = gradientFor(category, phase);
    // in the light theme the weather gradient stays as a tint under a light veil
    return theme === 'light'
      ? `linear-gradient(rgb(241 245 249 / 0.82), rgb(241 245 249 / 0.82)), ${gradient}`
      : gradient;
  }, [current?.weatherCode, consensus?.daily, theme]);

  const alerts = useMemo(
    () => (consensus ? deriveAlerts(consensus.hourly.slice(nowIdx, nowIdx + 48), consensus.timezone, units, lang) : []),
    [consensus, nowIdx, units, lang],
  );

  return (
    <div className="min-h-screen" style={{ background }}>
      <div className="mx-auto max-w-3xl px-3 py-4 flex flex-col gap-4">
        <Header
          city={city}
          onSelectCity={selectCity}
          actions={city && (
            <RefreshButton updatedAt={weather.updatedAt} refreshing={weather.refreshing} onRefresh={weather.refresh} />
          )}
        />

        {!city && (
          <section className="panel text-center py-14">
            <p className="text-2xl mb-2">⛅</p>
            <p className="text-slate-300">{t.app.start}</p>
          </section>
        )}

        {weather.status === 'loading' && (
          <section className="panel text-center py-14 animate-pulse">{t.app.loading}</section>
        )}

        {weather.status === 'error' && !consensus && (
          <section className="panel text-center py-10">
            <p className="text-rose-400 mb-3">{t.errors[weather.error ?? 'unexpected']}</p>
            <button onClick={weather.refresh} className="px-4 py-2 rounded-lg border border-slate-600 hover:border-sky-500">
              {t.app.retry}
            </button>
          </section>
        )}

        {consensus && current && city && (
          <>
            {weather.status === 'error' && (
              <p className="text-center text-xs text-rose-400">
                {t.app.refreshFailed} ·{' '}
                <button onClick={weather.refresh} className="underline hover:text-rose-300">{t.app.retryInline}</button>
              </p>
            )}
            <AlertsBanner alerts={alerts} />
            <CurrentCard
              current={current}
              today={consensus.daily[0]}
              agreement={consensus.agreement}
              sourcesTotal={consensus.sourceIds.length + weather.failedSources.length}
              failedCount={weather.failedSources.length}
              cityName={city.name}
            />
            <HourlyStrip hourly={consensus.hourly} startIdx={nowIdx} timezone={consensus.timezone} />
            <ChartsSection hourly={consensus.hourly} startIdx={nowIdx} timezone={consensus.timezone} />
            <DailyList daily={consensus.daily} timezone={consensus.timezone} />
            <AirQualityCard lat={city.lat} lon={city.lon} refreshKey={weather.updatedAt?.getTime() ?? 0} />
            <RadarMap lat={city.lat} lon={city.lon} />
            <SourcesTable sources={weather.sources} failed={weather.failedSources} consensus={consensus} />
          </>
        )}
      </div>
    </div>
  );
}
