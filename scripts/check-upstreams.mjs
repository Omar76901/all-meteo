// Checks that the external services used by the app still answer as expected.
// Runs daily in CI (.github/workflows/upstream-check.yml): a service that changes
// (e.g. CARTO starting to ask for an API key) fails the job instead of silently breaking the site.
// Usage: node scripts/check-upstreams.mjs

const UA = 'allMeteo upstream check (https://github.com/omar76901/all-meteo)';
const LAT = 45.4643, LON = 9.1895; // Milan: covered by all the European sources

async function get(url, accept) {
  const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { status: res.status });
  const type = res.headers.get('content-type') ?? '';
  if (accept && !type.startsWith(accept)) throw new Error(`content-type ${type}, expected ${accept}`);
  return res;
}

const json = async url => (await get(url, 'application/json')).json();
const bytes = async (url, accept) => Buffer.from(await (await get(url, accept)).arrayBuffer());

/**
 * A broken tile service often answers 200 with a placeholder image
 * ("API KEY REQUIRED", "Zoom Level Not Supported"), the same for every tile:
 * different tiles that all come back identical point to exactly this.
 */
async function distinctTiles(name, urls, accept = 'image/') {
  const [first, ...rest] = await Promise.all(urls.map(u => bytes(u, accept)));
  if (rest.every(t => t.equals(first))) throw new Error(`${name}: different tiles are all identical, probably a placeholder image`);
}

/**
 * Radar tiles at zoom 7 in distant, rainy areas. Where it is dry the tile is transparent, identical
 * to any other dry tile: only sampling the whole world guarantees different ones.
 */
const RADAR_TILES = [
  [67, 45], // Milan
  [65, 36], // Bergen
  [62, 39], // Glasgow
  [35, 54], // Miami
  [100, 62], // Kuala Lumpur
  [110, 68], // Darwin
  [117, 76], // Sydney
];

const checks = {
  'Open-Meteo forecast (multi-model)': async () => {
    const d = await json(`https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}` +
      '&hourly=temperature_2m&models=ecmwf_ifs025,icon_seamless,gfs_seamless&forecast_days=1&timeformat=unixtime');
    for (const m of ['ecmwf_ifs025', 'icon_seamless', 'gfs_seamless']) {
      if (!d.hourly?.[`temperature_2m_${m}`]?.some(v => v !== null)) throw new Error(`no data for ${m}`);
    }
  },
  'Open-Meteo geocoding': async () => {
    const d = await json('https://geocoding-api.open-meteo.com/v1/search?name=Milano&count=1&language=it');
    if (!d.results?.length) throw new Error('no results');
  },
  'Open-Meteo air quality': async () => {
    const d = await json(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${LAT}&longitude=${LON}` +
      '&current=european_aqi&hourly=european_aqi&forecast_days=1');
    if (typeof d.current?.european_aqi !== 'number') throw new Error('no AQI data');
  },
  'MET Norway': async () => {
    const d = await json(`https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=${LAT}&lon=${LON}`);
    if (!d.properties?.timeseries?.length) throw new Error('empty timeseries');
  },
  'BigDataCloud reverse geocoding': async () => {
    const d = await json(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${LAT}&longitude=${LON}&localityLanguage=it`);
    if (!d.city && !d.locality) throw new Error('no locality');
  },
  'RainViewer radar': async () => {
    const d = await json('https://api.rainviewer.com/public/weather-maps.json');
    const past = d.radar?.past ?? [];
    if (!past.length) throw new Error('no radar frames');
    const age = Date.now() / 1000 - past[past.length - 1].time;
    if (age > 3600) throw new Error(`latest frame is ${Math.round(age / 60)} min old`);
    const tile = (z, x, y) => `${d.host}${past[past.length - 1].path}/256/${z}/${x}/${y}/2/1_1.png`;
    // zoom 7 is the highest the app uses (maxNativeZoom in RadarMap)
    await distinctTiles('RainViewer', RADAR_TILES.map(([x, y]) => tile(7, x, y)), 'image/png');
  },
  'Esri basemap': async () => {
    const base = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas';
    await distinctTiles('Esri base',
      [`${base}/World_Dark_Gray_Base/MapServer/tile/7/46/68`, `${base}/World_Dark_Gray_Base/MapServer/tile/7/45/67`]);
    await distinctTiles('Esri labels',
      [`${base}/World_Dark_Gray_Reference/MapServer/tile/7/46/68`, `${base}/World_Dark_Gray_Reference/MapServer/tile/7/45/67`]);
  },
};

/** GitHub runners share IPs: others may have already used up an API's per-minute limit. */
const retryDelay = e => (e.status === 429 ? 70_000 : 10_000);

let failed = 0;
for (const [name, check] of Object.entries(checks)) {
  try {
    // second attempt: an isolated network error on the runner must not trigger an alert email
    await check().catch(e => new Promise(r => setTimeout(r, retryDelay(e))).then(check));
    console.log(`ok    ${name}`);
  } catch (e) {
    failed++;
    console.log(`FAIL  ${name}: ${e.message}`);
  }
}
process.exit(failed ? 1 : 0);
