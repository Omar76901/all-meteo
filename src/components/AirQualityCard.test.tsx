import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import type { AirQuality } from '../api/airQuality';
import { AirQualityCard } from './AirQualityCard';

const fetchAirQuality = vi.fn();
vi.mock('../api/airQuality', async original => ({
  ...(await original<typeof import('../api/airQuality')>()),
  fetchAirQuality: (...a: unknown[]) => fetchAirQuality(...a),
}));

afterEach(cleanup);

const aq: AirQuality = {
  aqi: 81,
  next24h: [{ time: '2026-07-15T10:00:00.000Z', aqi: 81 }, { time: '2026-07-15T11:00:00.000Z', aqi: 47 }],
  pollutants: [{ id: 'pm2_5', value: 92.9, index: 81 }, { id: 'ozone', value: 10, index: 5 }],
  pollen: [{ type: 'grass', value: 60 }],
};
const show = () => render(<AirQualityCard lat={45} lon={9} timezone="Europe/Rome" refreshKey={0} />);

describe('AirQualityCard', () => {
  test('level, advice, cleanest hour, main pollutant and pollen', async () => {
    fetchAirQuality.mockResolvedValue(aq);
    show();
    expect(await screen.findByText('Air is very poor')).toBeTruthy();
    expect(screen.getByRole('img', { name: '81, very poor' })).toBeTruthy();
    expect(screen.getByText(/Consider reducing intense activities/)).toBeTruthy();
    expect(screen.getByText('Cleanest around 13:00')).toBeTruthy();
    expect(screen.getByText('Mainly PM2.5')).toBeTruthy();
    expect(screen.getByText(/Grasses, high/)).toBeTruthy();
  });
  test('the index may come from a pollutant that is not listed: none is blamed', async () => {
    fetchAirQuality.mockResolvedValue({ ...aq, aqi: 95 });
    show();
    expect(await screen.findByText('Pollutants')).toBeTruthy();
    expect(screen.queryByText(/Mainly/)).toBeNull();
  });
  test('service down → no panel', async () => {
    fetchAirQuality.mockRejectedValue(new Error('down'));
    const { container } = show();
    await vi.waitFor(() => expect(fetchAirQuality).toHaveBeenCalled());
    expect(container.innerHTML).toBe('');
  });
});
