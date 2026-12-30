import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test } from 'vitest';
import type { ConsensusHourlyPoint } from '../domain/consensus';
import { ForecastChart } from './ForecastChart';

afterEach(cleanup);

const mk = (i: number, over: Partial<ConsensusHourlyPoint> = {}): ConsensusHourlyPoint => ({
  time: new Date(Date.UTC(2026, 6, 15, 10 + i)).toISOString(),
  temperature: 20 + i, apparentTemperature: 19, precipitation: i === 1 ? 1.5 : 0,
  precipitationProbability: 30, windSpeed: 10, windGusts: 18, windDirection: 0,
  humidity: 50, pressure: 1013, uvIndex: 3, weatherCode: 2,
  temperatureBySource: { a: 19 + i, b: 21 + i }, temperatureSpread: 2, sourcesCount: 2, ...over,
});
const show = (hourly: ConsensusHourlyPoint[]) =>
  render(<ForecastChart hourly={hourly} daily={[]} startIdx={0} timezone="Europe/Rome" />);

describe('ForecastChart', () => {
  test('describes the current hour, the arrow keys move through the hours', () => {
    show(Array.from({ length: 49 }, (_, i) => mk(i)));
    const slider = screen.getByRole('slider', { name: 'Next 48 hours' });
    expect(slider.getAttribute('aria-valuetext')).toMatch(/12:00: 20°, 19.0° – 21.0°, 0.0 mm\/h, 30% chance of rain, partly cloudy/);
    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    expect(slider.getAttribute('aria-valuetext')).toMatch(/13:00: 21°.*1.5 mm\/h/);
    fireEvent.keyDown(slider, { key: 'End' });
    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    expect(slider.getAttribute('aria-valuenow')).toBe('48');
  });
  test('missing temperatures are skipped, even all of them', () => {
    const { container } = show([mk(0), mk(1, { temperature: null }), mk(2)]);
    expect(screen.getByRole('slider').getAttribute('aria-valuemax')).toBe('1');
    expect(container.innerHTML).not.toMatch(/NaN|Infinity/);
    cleanup();
    expect(show([mk(0, { temperature: null })]).container.innerHTML).not.toMatch(/NaN|Infinity/);
  });
});
