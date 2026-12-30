// @vitest-environment node
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

const script = fileURLToPath(new URL('./check-upstreams.mjs', import.meta.url));

/** Runs the real script in a separate process, with simulated network and waits. */
function run(scenario: { radar: 'dry' | 'placeholder'; rateLimitMs?: number }) {
  const stub = `
    const scenario = ${JSON.stringify(scenario)};
    let clock = 0;
    globalThis.setTimeout = (fn, ms) => { clock += ms; queueMicrotask(fn); };
    const json = d => new Response(JSON.stringify(d), { headers: { 'content-type': 'application/json' } });
    const png = s => new Response(s, { headers: { 'content-type': 'image/png' } });
    globalThis.fetch = async input => {
      const url = String(input);
      if (url.includes('/v1/forecast')) {
        if (clock < (scenario.rateLimitMs ?? 0)) return new Response('{}', { status: 429 });
        return json({ hourly: { temperature_2m_ecmwf_ifs025: [1], temperature_2m_icon_seamless: [1], temperature_2m_gfs_seamless: [1] } });
      }
      if (url.includes('geocoding-api')) return json({ results: [{}] });
      if (url.includes('air-quality')) return json({ current: { european_aqi: 1 } });
      if (url.includes('api.met.no')) return json({ properties: { timeseries: [{}] } });
      if (url.includes('bigdatacloud')) return json({ city: 'Milano' });
      if (url.includes('weather-maps.json'))
        return json({ host: 'https://tilecache.rainviewer.com', radar: { past: [{ time: Date.now() / 1000, path: '/v2/radar/a' }] } });
      if (url.includes('tilecache')) {
        if (scenario.radar === 'placeholder') return png('placeholder');
        // dry over northern Italy (transparent, identical tiles) but raining elsewhere
        return png(/\\/7\\/6[78]\\/4[56]\\//.test(url) ? 'transparent' : url);
      }
      return png(url);
    };`;
  return new Promise<{ code: number; out: string }>(resolve => {
    execFile(process.execPath, ['--import', `data:text/javascript,${encodeURIComponent(stub)}`, script],
      (err, stdout, stderr) => resolve({ code: err ? 1 : 0, out: stdout + stderr }));
  });
}

describe('check-upstreams', () => {
  test('no rain over northern Italy: identical empty tiles are not a failure', async () => {
    const { code, out } = await run({ radar: 'dry' });
    expect(out).toContain('ok    RainViewer radar');
    expect(code).toBe(0);
  });
  test('same image everywhere: placeholder, the check fails', async () => {
    const { code, out } = await run({ radar: 'placeholder' });
    expect(out).toContain('FAIL  RainViewer radar');
    expect(code).toBe(1);
  });
  test('429 from the per-minute limit: the second attempt waits long enough', async () => {
    const { code, out } = await run({ radar: 'dry', rateLimitMs: 60_000 });
    expect(out).toContain('ok    Open-Meteo forecast');
    expect(code).toBe(0);
  });
  test('persistent 429: the check fails', async () => {
    const { code, out } = await run({ radar: 'dry', rateLimitMs: 3_600_000 });
    expect(out).toContain('FAIL  Open-Meteo forecast (multi-model): HTTP 429');
    expect(code).toBe(1);
  });
});
