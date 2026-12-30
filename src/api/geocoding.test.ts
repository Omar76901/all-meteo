import { afterEach, describe, expect, test, vi } from 'vitest';
import { reverseGeocode, searchCities } from './geocoding';
import { geocodingFixture, reverseFixture } from './__fixtures__/misc';

const mockFetch = (body: unknown) =>
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body))));

afterEach(() => vi.unstubAllGlobals());

describe('searchCities', () => {
  test('maps results to City with region', async () => {
    mockFetch(geocodingFixture);
    const cities = await searchCities('mila', 'it');
    expect(cities).toEqual([
      { name: 'Milano', region: 'Lombardia', lat: 45.4643, lon: 9.1895 },
      { name: 'Milano', region: 'Italia', lat: 45.6, lon: 9.3 },
    ]);
    expect(String(vi.mocked(fetch).mock.calls[0][0])).toContain('language=it');
  });
  test('short query → [] without fetching', async () => {
    mockFetch(geocodingFixture);
    expect(await searchCities('m', 'en')).toEqual([]);
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe('reverseGeocode', () => {
  test('uses city, falls back to locality, then to an empty name', async () => {
    mockFetch(reverseFixture);
    expect((await reverseGeocode(45.46, 9.19, 'en')).name).toBe('Milano');
    mockFetch({ locality: 'Brera' });
    expect((await reverseGeocode(45.46, 9.19, 'en')).name).toBe('Brera');
    mockFetch({});
    expect((await reverseGeocode(45.46, 9.19, 'en')).name).toBe('');
  });
});
