import { describe, expect, test } from 'vitest';
import { cityUrlSearch, getUrlCity } from './urlCity';

describe('city in the URL', () => {
  test('round trip', () => {
    const c = { name: 'Reggio Emilia', lat: 44.698993, lon: 10.631046 };
    expect(getUrlCity(cityUrlSearch(c))).toEqual({ name: 'Reggio Emilia', lat: 44.699, lon: 10.631 });
  });
  test('falls back to the coordinates without a name', () => {
    expect(getUrlCity('?lat=45.5&lon=9.2')?.name).toBe('45.50, 9.20');
  });
  test('missing or invalid parameters → null', () => {
    expect(getUrlCity('')).toBeNull();
    expect(getUrlCity('?lat=45')).toBeNull();
    expect(getUrlCity('?lat=abc&lon=9')).toBeNull();
    expect(getUrlCity('?lat=95&lon=9')).toBeNull();
  });
});

describe('city name from a link', () => {
  test('strips control and text-direction characters', () => {
    expect(getUrlCity('?lat=45&lon=9&name=' + encodeURIComponent('Mi\u202Elano\u0000'))?.name).toBe('Milano');
  });
  test('truncates names that are too long', () => {
    const name = getUrlCity('?lat=45&lon=9&name=' + 'A'.repeat(500))!.name;
    expect(name.length).toBe(60);
    expect(name.endsWith('…')).toBe(true);
  });
  test('only spaces or invisible characters → coordinates', () => {
    expect(getUrlCity('?lat=45&lon=9&name=' + encodeURIComponent(' \u200B '))?.name).toBe('45.00, 9.00');
  });
});
