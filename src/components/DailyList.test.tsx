import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { DailyPoint, HourlyPoint } from '../domain/types';
import { DailyList } from './DailyList';

const day = (date: string, over: Partial<DailyPoint> = {}): DailyPoint => ({
  date, tempMin: 16.2, tempMax: 24.8, precipitationSum: 1.2, precipitationProbability: 45, windSpeedMax: 14, weatherCode: 2,
  sunrise: `${date}T04:00:00.000Z`, sunset: `${date}T19:10:00.000Z`, ...over,
});
const hour = (time: string, over: Partial<HourlyPoint> = {}): HourlyPoint => ({
  time, temperature: 20, apparentTemperature: null, precipitation: 0, precipitationProbability: null, windSpeed: null,
  windGusts: null, windDirection: null, humidity: null, pressure: null, uvIndex: null, weatherCode: 2, ...over,
});

beforeEach(() => { vi.useFakeTimers({ now: new Date('2026-07-15T08:00:00.000Z') }); });
afterEach(() => { cleanup(); vi.useRealTimers(); });

const expanded = () => screen.getAllByRole('button').map(b => b.getAttribute('aria-expanded'));

describe('DailyList', () => {
  test('row with sky, rain and temperatures', () => {
    render(<DailyList daily={[day('2026-07-15')]} hourly={[]} timezone="Europe/Rome" />);
    const row = within(screen.getByRole('button'));
    for (const text of ['Today', 'Partly cloudy', '45%', '1.2 mm', '16°', '25°']) expect(row.getByText(text)).toBeTruthy();
  });
  test('today starts open; one day at a time, and all can be closed', () => {
    render(<DailyList daily={[day('2026-07-15'), day('2026-07-16')]} hourly={[]} timezone="Europe/Rome" />);
    expect(expanded()).toEqual(['true', 'false']);
    fireEvent.click(screen.getAllByRole('button')[1]);
    expect(expanded()).toEqual(['false', 'true']);
    fireEvent.click(screen.getAllByRole('button')[1]);
    expect(expanded()).toEqual(['false', 'false']);
  });
  test('the details say when it rains most and how strong the gusts are', () => {
    render(<DailyList daily={[day('2026-07-15')]} timezone="Europe/Rome" hourly={[
      hour('2026-07-15T10:00:00.000Z'), hour('2026-07-15T13:00:00.000Z', { precipitation: 2.4, windGusts: 62 }),
    ]} />);
    expect(screen.getByText('Wettest around 15:00, 2.4 mm in 3 hours. Gusts up to 62 km/h.')).toBeTruthy();
    expect(screen.getByText('06:00')).toBeTruthy(); // sunrise in Rome
  });
  test('a saved forecast starting from yesterday shows from today on', () => {
    render(<DailyList daily={[day('2026-07-14'), day('2026-07-15')]} hourly={[]} timezone="Europe/Rome" />);
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.getByText('Today')).toBeTruthy();
  });
});
