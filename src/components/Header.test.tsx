import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { I18nProvider } from '../state/i18n';
import { ThemeProvider } from '../state/theme';
import { UnitsProvider } from '../state/units';
import { Header } from './Header';

afterEach(cleanup);

beforeEach(() => localStorage.clear());

describe('Header', () => {
  test('shows brand, search and GPS', () => {
    render(<Header city={null} onSelectCity={() => {}} />);
    expect(screen.getByText('allMeteo')).toBeTruthy();
    expect(screen.getByLabelText('Search city')).toBeTruthy();
    expect(screen.getByLabelText('Use my location')).toBeTruthy();
  });
  test('shows the favourite toggle when a city is set', () => {
    render(<Header city={{ name: 'Milano', lat: 45.46, lon: 9.19 }} onSelectCity={() => {}} />);
    expect(screen.getByLabelText('Add to favourites')).toBeTruthy();
  });
});

describe('Header · units', () => {
  test('the buttons change and remember the units', () => {
    render(<UnitsProvider><Header city={null} onSelectCity={() => {}} /></UnitsProvider>);
    fireEvent.click(screen.getByLabelText(/Temperature unit: °C/));
    fireEvent.click(screen.getByLabelText(/Wind unit: km\/h/));
    expect(screen.getByLabelText(/Temperature unit: °F/)).toBeTruthy();
    expect(screen.getByLabelText(/Wind unit: m\/s/)).toBeTruthy();
    expect(JSON.parse(localStorage.getItem('allmeteo:units')!)).toEqual({ temp: 'F', wind: 'ms' });
  });
});

describe('Header · theme', () => {
  test('dark → light → system, applied to the page and remembered', () => {
    render(<ThemeProvider><Header city={null} onSelectCity={() => {}} /></ThemeProvider>);
    expect(document.documentElement.dataset.theme).toBe('dark');
    fireEvent.click(screen.getByLabelText(/Theme: dark/));
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem('allmeteo:theme')).toBe('light');
    fireEvent.click(screen.getByLabelText(/Theme: light/));
    expect(screen.getByLabelText(/Theme: same as system/)).toBeTruthy();
  });
});

describe('Header · language', () => {
  test('English by default even on an Italian browser; the choice is applied and remembered', () => {
    vi.stubGlobal('navigator', { ...navigator, language: 'it-IT', languages: ['it-IT'] });
    try {
      render(<I18nProvider><Header city={null} onSelectCity={() => {}} /></I18nProvider>);
      expect(document.documentElement.lang).toBe('en');
      fireEvent.click(screen.getByRole('button', { name: 'it' }));
      expect(screen.getByLabelText('Cerca città')).toBeTruthy();
      expect(document.documentElement.lang).toBe('it');
      cleanup();
      render(<I18nProvider><Header city={null} onSelectCity={() => {}} /></I18nProvider>);
      expect(screen.getByLabelText('Cerca città')).toBeTruthy();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('Header · GPS position', () => {
  test('rounds coordinates to ~1 km before using them', async () => {
    const getCurrentPosition = vi.fn((ok: PositionCallback) =>
      ok({ coords: { latitude: 45.698312, longitude: 9.677345 } } as GeolocationPosition));
    vi.stubGlobal('navigator', { ...navigator, geolocation: { getCurrentPosition } });
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({}), { status: 500 })));
    const onSelectCity = vi.fn();
    try {
      render(<Header city={null} onSelectCity={onSelectCity} />);
      fireEvent.click(screen.getByLabelText('Use my location'));
      await vi.waitFor(() => expect(onSelectCity).toHaveBeenCalled());
      expect(onSelectCity.mock.calls[0][0]).toMatchObject({ lat: 45.7, lon: 9.68 });
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
