import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, test } from 'vitest';
import type { DayPhase, SceneKind } from '../domain/scene';
import { WeatherScene } from './WeatherScene';

afterEach(cleanup);

const KINDS: SceneKind[] = ['clear', 'partly', 'cloudy', 'fog', 'rain', 'snow', 'storm', 'wind'];
const PHASES: DayPhase[] = ['dawn', 'day', 'dusk', 'night'];

const draw = (kind: SceneKind, phase: DayPhase, feelsLike: number | null = 12) =>
  render(<WeatherScene scene={{ kind, phase, sun: 0.5, feelsLike }}>text</WeatherScene>).container;

describe('WeatherScene', () => {
  test('every combination draws a valid scene', () => {
    for (const kind of KINDS)
      for (const phase of PHASES) {
        const html = draw(kind, phase).innerHTML;
        expect(html, `${kind} ${phase}`).not.toMatch(/undefined|NaN/);
        cleanup();
      }
  });
  test('smoke when it is cold, flowers when it is warm, neither without a temperature', () => {
    const flowers = (c: HTMLElement) => c.querySelectorAll('circle[fill="#e58a7b"]').length;
    const smoke = (c: HTMLElement) => c.querySelectorAll('.scene-smoke').length;
    const cold = draw('clear', 'day', 3), warm = draw('clear', 'day', 22), unknown = draw('clear', 'day', null);
    expect([smoke(cold), flowers(cold)]).toEqual([3, 0]);
    expect(smoke(warm)).toBe(0);
    expect(flowers(warm)).toBeGreaterThan(0);
    expect([smoke(unknown), flowers(unknown)]).toEqual([0, 0]);
  });
});
