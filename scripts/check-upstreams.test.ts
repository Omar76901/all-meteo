// @vitest-environment node
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

const script = fileURLToPath(new URL('./check-upstreams.mjs', import.meta.url));

/** Lancia lo script vero in un processo a parte, con rete e attese simulate. */
function run(scenario: { radar: 'asciutto' | 'segnaposto'; rateLimitMs?: number }) {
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
        if (scenario.radar === 'segnaposto') return png('segnaposto');
        // non piove sul nord Italia (tile trasparenti, identiche) ma altrove sì
        return png(/\\/7\\/6[78]\\/4[56]\\//.test(url) ? 'trasparente' : url);
      }
      return png(url);
    };`;
  return new Promise<{ code: number; out: string }>(resolve => {
    execFile(process.execPath, ['--import', `data:text/javascript,${encodeURIComponent(stub)}`, script],
      (err, stdout, stderr) => resolve({ code: err ? 1 : 0, out: stdout + stderr }));
  });
}

describe('check-upstreams', () => {
  test('niente pioggia sul nord Italia: tile vuote identiche non sono un guasto', async () => {
    const { code, out } = await run({ radar: 'asciutto' });
    expect(out).toContain('ok    RainViewer radar');
    expect(code).toBe(0);
  });
  test('stessa immagine ovunque: segnaposto, il check fallisce', async () => {
    const { code, out } = await run({ radar: 'segnaposto' });
    expect(out).toContain('FAIL  RainViewer radar');
    expect(code).toBe(1);
  });
  test('429 per limite al minuto: il secondo tentativo aspetta abbastanza', async () => {
    const { code, out } = await run({ radar: 'asciutto', rateLimitMs: 60_000 });
    expect(out).toContain('ok    Open-Meteo forecast');
    expect(code).toBe(0);
  });
  test('429 che non passa: il check fallisce', async () => {
    const { code, out } = await run({ radar: 'asciutto', rateLimitMs: 3_600_000 });
    expect(out).toContain('FAIL  Open-Meteo forecast (multi-modello): HTTP 429');
    expect(code).toBe(1);
  });
});
