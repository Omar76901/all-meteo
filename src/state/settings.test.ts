import { beforeEach, describe, expect, test, vi } from 'vitest';
import { getFavorites, getLastCity, getSnapshot, isFavorite, setLastCity, setSnapshot, toggleFavorite } from './settings';

const milano = { name: 'Milano', lat: 45.4643, lon: 9.1895 };
const roma = { name: 'Roma', lat: 41.8919, lon: 12.5113 };

beforeEach(() => localStorage.clear());

describe('favourites', () => {
  test('toggle adds and removes, and persists', () => {
    expect(getFavorites()).toEqual([]);
    toggleFavorite(milano);
    toggleFavorite(roma);
    expect(getFavorites().map(c => c.name)).toEqual(['Milano', 'Roma']);
    expect(isFavorite(milano)).toBe(true);
    toggleFavorite({ ...milano, name: 'MILANO CENTRO' }); // same coordinates → same city
    expect(getFavorites().map(c => c.name)).toEqual(['Roma']);
  });
  test('corrupted localStorage → []', () => {
    localStorage.setItem('allmeteo:favorites', '{non-json');
    expect(getFavorites()).toEqual([]);
  });
  test('a throwing setItem (quota exceeded) does not propagate the error', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    try {
      expect(() => toggleFavorite(milano)).not.toThrow();
    } finally {
      spy.mockRestore();
    }
  });
});

describe('last city', () => {
  test('set/get', () => {
    expect(getLastCity()).toBeNull();
    setLastCity(roma);
    expect(getLastCity()!.name).toBe('Roma');
  });
  test('corrupted localStorage → null', () => {
    localStorage.setItem('allmeteo:lastCity', '{non-json');
    expect(getLastCity()).toBeNull();
  });
  test('a throwing setItem (quota exceeded) does not propagate the error', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    try {
      expect(() => setLastCity(roma)).not.toThrow();
    } finally {
      spy.mockRestore();
    }
  });
});

describe('last forecast preview', () => {
  test('only valid for the same city and expires after 12 hours', () => {
    const savedAt = new Date('2026-07-15T12:00:00Z');
    setSnapshot(milano, [], [{ id: 'gfs', name: 'GFS (NOAA)' }], savedAt);
    expect(getSnapshot(milano, savedAt.getTime() + 60_000)?.failedSources).toHaveLength(1);
    expect(getSnapshot(roma, savedAt.getTime())).toBeNull();
    expect(getSnapshot(milano, savedAt.getTime() + 13 * 3600_000)).toBeNull();
  });
});

describe('tampered saved data', () => {
  test('favourites and last city without valid coordinates are ignored', () => {
    localStorage.setItem('allmeteo:favorites', JSON.stringify([milano, { name: 'x' }, null, { name: 'y', lat: '45', lon: 9 }]));
    expect(getFavorites()).toEqual([milano]);
    localStorage.setItem('allmeteo:favorites', JSON.stringify({ not: 'an array' }));
    expect(getFavorites()).toEqual([]);
    localStorage.setItem('allmeteo:lastCity', JSON.stringify({ name: 'Roma', lat: 999, lon: 12 }));
    expect(getLastCity()).toBeNull();
  });
  test('wrongly shaped preview → null instead of an error later on', () => {
    const savedAt = new Date('2026-07-15T12:00:00Z');
    setSnapshot(milano, [], [], savedAt);
    const raw = JSON.parse(localStorage.getItem('allmeteo:snapshot')!);
    localStorage.setItem('allmeteo:snapshot', JSON.stringify({ ...raw, sources: [{ sourceId: 'x', hourly: 'nope', daily: [] }] }));
    expect(getSnapshot(milano, savedAt.getTime())).toBeNull();
  });
});
