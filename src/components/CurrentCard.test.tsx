import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test } from 'vitest';
import type { ConsensusHourlyPoint } from '../domain/consensus';
import { CurrentCard } from './CurrentCard';

afterEach(cleanup);

const current: ConsensusHourlyPoint = {
  time: '2026-07-15T12:00:00.000Z', temperature: 21.34, apparentTemperature: 19.8,
  precipitation: 0, precipitationProbability: 35, windSpeed: 8, windGusts: 15,
  windDirection: 180, humidity: 55, pressure: 1013, uvIndex: 3, weatherCode: 2,
  temperatureBySource: { ecmwf: 20.9, icon: 21.5, gfs: null }, temperatureSpread: 0.6, sourcesCount: 4,
};

describe('CurrentCard', () => {
  test('rounded temperature, condition, agreement and range between sources', () => {
    render(<CurrentCard current={current} daily={[]} agreement="high" sourcesTotal={4} failedCount={0} cityName="Milano" />);
    expect(screen.getByRole('heading', { name: 'Milano' })).toBeTruthy();
    expect(screen.getByText('21°')).toBeTruthy();
    expect(screen.getByText('Partly cloudy')).toBeTruthy();
    expect(screen.getByText('Feels like 20°')).toBeTruthy();
    expect(screen.getByText('Models agree')).toBeTruthy();
    expect(screen.getByText('4 sources, right now')).toBeTruthy();
    expect(screen.getByText('20.9°')).toBeTruthy();
    expect(screen.getByText('21.5°')).toBeTruthy();
  });
  test('missing source → 3 of 4 sources', () => {
    render(<CurrentCard current={current} daily={[]} agreement="medium" sourcesTotal={4} failedCount={1} cityName="Milano" />);
    expect(screen.getByText('3 of 4 sources, right now')).toBeTruthy();
  });
  test('strong gusts are mentioned next to the sky', () => {
    render(<CurrentCard current={{ ...current, windGusts: 70 }} daily={[]} agreement="high" sourcesTotal={4} failedCount={0} cityName="Milano" />);
    expect(screen.getByText('Partly cloudy, windy')).toBeTruthy();
  });
  test('a single source has no range to show', () => {
    render(<CurrentCard current={{ ...current, temperatureBySource: { ecmwf: 21 } }} daily={[]} agreement="low" sourcesTotal={1} failedCount={0} cityName="Milano" />);
    expect(screen.queryByText('21.0°')).toBeNull();
  });
});
