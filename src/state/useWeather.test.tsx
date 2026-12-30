import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { SourceForecast } from '../domain/types';

const okSource: SourceForecast = {
  sourceId: 'ecmwf', sourceName: 'ECMWF', timezone: 'Europe/Rome', daily: [],
  hourly: [{
    time: '2026-07-15T12:00:00.000Z', temperature: 21, apparentTemperature: 20,
    precipitation: 0, precipitationProbability: 10, windSpeed: 8, windGusts: 15,
    windDirection: 180, humidity: 55, pressure: 1013, uvIndex: 3, weatherCode: 1,
  }],
};

function makeSource(temperature: number): SourceForecast {
  return {
    sourceId: 'ecmwf', sourceName: 'ECMWF', timezone: 'Europe/Rome', daily: [],
    hourly: [{
      time: '2026-07-15T12:00:00.000Z', temperature, apparentTemperature: temperature,
      precipitation: 0, precipitationProbability: 10, windSpeed: 8, windGusts: 15,
      windDirection: 180, humidity: 55, pressure: 1013, uvIndex: 3, weatherCode: 1,
    }],
  };
}

const fetchAllSources = vi.fn();
vi.mock('../api/sources', () => ({ fetchAllSources: (...a: unknown[]) => fetchAllSources(...a) }));

import { setSnapshot } from './settings';
import { useWeather } from './useWeather';

beforeEach(() => localStorage.clear());
// hooks left mounted would keep refreshing during the following tests
afterEach(cleanup);

const milano = { name: 'Milano', lat: 45.4643, lon: 9.1895 };

describe('useWeather', () => {
  test('loads and builds the consensus', async () => {
    fetchAllSources.mockResolvedValue({ ok: [okSource], failed: [{ id: 'gfs', name: 'GFS (NOAA)' }] });
    const { result } = renderHook(() => useWeather(milano));
    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.consensus!.hourly[0].temperature).toBe(21);
    expect(result.current.failedSources).toEqual([{ id: 'gfs', name: 'GFS (NOAA)' }]);
    expect(result.current.updatedAt).toBeInstanceOf(Date);
  });
  test('all sources down → error', async () => {
    fetchAllSources.mockResolvedValue({ ok: [], failed: [{ id: 'ecmwf', name: 'ECMWF' }] });
    const { result } = renderHook(() => useWeather(milano));
    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.error).toBe('noSources');
  });
  test('stays idle without a city', async () => {
    const { result } = renderHook(() => useWeather(null));
    expect(result.current.status).toBe('idle');
  });
  test('refresh fetches again', async () => {
    fetchAllSources.mockResolvedValue({ ok: [okSource], failed: [] });
    const { result } = renderHook(() => useWeather(milano));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    const calls = fetchAllSources.mock.calls.length;
    await act(async () => result.current.refresh());
    expect(fetchAllSources.mock.calls.length).toBe(calls + 1);
  });

  test('no loading flicker on refresh', async () => {
    fetchAllSources.mockResolvedValue({ ok: [okSource], failed: [] });
    const { result } = renderHook(() => useWeather(milano));
    await waitFor(() => expect(result.current.status).toBe('ready'));

    let resolveRefresh: (v: unknown) => void;
    const pending = new Promise(r => { resolveRefresh = r; });
    fetchAllSources.mockReturnValueOnce(pending);

    act(() => { result.current.refresh(); });
    expect(result.current.status).toBe('ready');
    expect(result.current.refreshing).toBe(true);

    await act(async () => {
      resolveRefresh({ ok: [okSource], failed: [] });
      await pending;
    });
    expect(result.current.status).toBe('ready');
    expect(result.current.refreshing).toBe(false);
  });

  test('auto-refresh respects document visibility', async () => {
    vi.useFakeTimers();
    try {
      fetchAllSources.mockResolvedValue({ ok: [okSource], failed: [] });
      const { result } = renderHook(() => useWeather(milano));
      await vi.waitFor(() => expect(result.current.status).toBe('ready'));

      const callsAfterInitial = fetchAllSources.mock.calls.length;

      Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
      await vi.advanceTimersByTimeAsync(15 * 60 * 1000);
      expect(fetchAllSources.mock.calls.length).toBe(callsAfterInitial);

      Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
      await vi.advanceTimersByTimeAsync(15 * 60 * 1000);
      expect(fetchAllSources.mock.calls.length).toBe(callsAfterInitial + 1);
    } finally {
      vi.useRealTimers();
      Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
    }
  });

  test('coming back to the page refreshes at once, but only if the data is old', async () => {
    vi.useFakeTimers();
    const show = (value: string) => {
      Object.defineProperty(document, 'visibilityState', { value, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    };
    try {
      fetchAllSources.mockResolvedValue({ ok: [okSource], failed: [] });
      const { result } = renderHook(() => useWeather(milano));
      await vi.waitFor(() => expect(result.current.status).toBe('ready'));
      const calls = fetchAllSources.mock.calls.length;

      show('hidden');
      await vi.advanceTimersByTimeAsync(5 * 60 * 1000);
      show('visible');
      expect(fetchAllSources.mock.calls.length).toBe(calls);

      show('hidden');
      await vi.advanceTimersByTimeAsync(60 * 60 * 1000);
      await act(async () => show('visible'));
      expect(fetchAllSources.mock.calls.length).toBe(calls + 1);
    } finally {
      vi.useRealTimers();
      Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
    }
  });

  test('drops the stale response when the city changes mid-flight', async () => {
    let resolveA: (v: unknown) => void;
    const pA = new Promise(r => { resolveA = r; });
    fetchAllSources.mockReturnValueOnce(pA);

    const roma = { name: 'Roma', lat: 41.9028, lon: 12.4964 };
    const { result, rerender } = renderHook(({ city }) => useWeather(city), {
      initialProps: { city: milano as typeof milano | typeof roma },
    });
    expect(result.current.status).toBe('loading');

    fetchAllSources.mockResolvedValueOnce({ ok: [makeSource(99)], failed: [] });
    rerender({ city: roma });
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.consensus!.hourly[0].temperature).toBe(99);

    await act(async () => {
      resolveA({ ok: [makeSource(1)], failed: [] });
      await pA;
    });

    expect(result.current.consensus!.hourly[0].temperature).toBe(99);
  });
  test('on city change the previous city\'s data does not linger, even if the fetch fails', async () => {
    fetchAllSources.mockResolvedValueOnce({ ok: [makeSource(5)], failed: [] });
    const roma = { name: 'Roma', lat: 41.9028, lon: 12.4964 };
    const { result, rerender } = renderHook(({ city }) => useWeather(city), { initialProps: { city: milano } });
    await waitFor(() => expect(result.current.status).toBe('ready'));

    let resolve: (v: unknown) => void;
    fetchAllSources.mockReturnValueOnce(new Promise(r => { resolve = r; }));
    rerender({ city: roma });
    expect(result.current.status).toBe('loading');
    expect(result.current.consensus).toBeNull();

    await act(async () => resolve({ ok: [], failed: [{ id: 'global', name: 'Global models' }] }));
    expect(result.current.status).toBe('error');
    expect(result.current.consensus).toBeNull();
  });
  test('on city change shows the saved forecast immediately, then refreshes it', async () => {
    setSnapshot(milano, [makeSource(5)], [], new Date());
    let resolve: (v: unknown) => void;
    fetchAllSources.mockReturnValueOnce(new Promise(r => { resolve = r; }));
    const { result } = renderHook(() => useWeather(milano));
    expect(result.current.status).toBe('ready');
    expect(result.current.consensus!.hourly[0].temperature).toBe(5);
    await act(async () => resolve({ ok: [makeSource(7)], failed: [] }));
    expect(result.current.consensus!.hourly[0].temperature).toBe(7);
  });
  test('saves the downloaded forecast for the next start', async () => {
    fetchAllSources.mockResolvedValue({ ok: [makeSource(12)], failed: [] });
    const { result } = renderHook(() => useWeather(milano));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    fetchAllSources.mockReturnValueOnce(new Promise(() => {}));
    const { result: reopened } = renderHook(() => useWeather(milano));
    expect(reopened.current.consensus!.hourly[0].temperature).toBe(12);
  });
});
