import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchAllSources } from '../api/sources';
import { buildConsensus, type ConsensusForecast } from '../domain/consensus';
import type { City, SourceForecast } from '../domain/types';
import { startAutoRefresh } from './autoRefresh';
import { getSnapshot, setSnapshot } from './settings';

const REFRESH_MS = 15 * 60 * 1000;

export type WeatherError = 'noSources' | 'unexpected';

export interface WeatherState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  consensus: ConsensusForecast | null;
  sources: SourceForecast[];
  failedSources: { id: string; name: string }[];
  updatedAt: Date | null;
  error: WeatherError | null;
}

const IDLE: WeatherState = {
  status: 'idle', consensus: null, sources: [], failedSources: [], updatedAt: null, error: null,
};

export function useWeather(city: City | null): WeatherState & { refreshing: boolean; refresh: () => void } {
  const [state, setState] = useState<WeatherState>(IDLE);
  const [refreshing, setRefreshing] = useState(false);
  const lat = city?.lat, lon = city?.lon;
  const requestSeq = useRef(0);
  const lastLoad = useRef(0);
  const shownCity = useRef<string | null>(null);

  const load = useCallback(async () => {
    if (lat === undefined || lon === undefined) {
      requestSeq.current++;
      shownCity.current = null;
      setState(IDLE);
      setRefreshing(false);
      return;
    }
    const seq = ++requestSeq.current;
    lastLoad.current = Date.now();
    setRefreshing(true);
    const key = `${lat},${lon}`;
    // on city change show the last saved forecast right away, if any, while the new one loads
    const cityChanged = shownCity.current !== key;
    const snapshot = cityChanged ? getSnapshot({ lat, lon }) : null;
    const fromSnapshot = snapshot && buildConsensus(snapshot.sources);
    shownCity.current = key;
    if (snapshot && fromSnapshot) {
      setState({
        status: 'ready', consensus: fromSnapshot, sources: snapshot.sources, failedSources: snapshot.failedSources,
        updatedAt: new Date(snapshot.savedAt), error: null,
      });
    } else if (cityChanged) {
      // otherwise the previous city's data would appear under the new city's name
      setState({ ...IDLE, status: 'loading' });
    } else {
      setState(s => ({ ...s, status: s.consensus ? s.status : 'loading', error: null }));
    }
    try {
      const { ok, failed } = await fetchAllSources(lat, lon);
      if (seq !== requestSeq.current) return;
      const consensus = buildConsensus(ok);
      if (!consensus) {
        setState(s => ({ ...s, status: 'error', error: 'noSources', failedSources: failed }));
        return;
      }
      const updatedAt = new Date();
      setSnapshot({ lat, lon }, ok, failed, updatedAt);
      setState({ status: 'ready', consensus, sources: ok, failedSources: failed, updatedAt, error: null });
    } catch (e) {
      if (seq !== requestSeq.current) return;
      setState(s => ({ ...s, status: 'error', error: 'unexpected' }));
      console.error(e);
    } finally {
      if (seq === requestSeq.current) setRefreshing(false);
    }
  }, [lat, lon]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => startAutoRefresh(() => void load(), REFRESH_MS, () => lastLoad.current), [load]);

  return { ...state, refreshing, refresh: () => void load() };
}
