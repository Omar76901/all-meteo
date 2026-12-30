import { fetchJson } from './http';

export interface RadarFrame { time: number; path: string }

interface RVResponse { host: string; radar?: { past?: RadarFrame[]; nowcast?: RadarFrame[] } }

/** The only tile host allowed by the CSP (img-src): any other would be blocked anyway. */
export const RADAR_TILE_HOST = 'https://tilecache.rainviewer.com';
const FRAME_PATH = /^\/v2\/radar\/[A-Za-z0-9_]+$/;

/**
 * Host and path end up in the tile URL: they are accepted only in the expected form,
 * so a tampered response cannot load images from elsewhere.
 */
export function parseRadarFrames(data: unknown): { host: string; frames: RadarFrame[]; pastCount: number } {
  const d = data as RVResponse;
  if (d?.host !== RADAR_TILE_HOST) throw new Error(`host radar inatteso: ${String(d?.host)}`);
  const valid = (list: unknown) => (Array.isArray(list) ? list : []).filter((f): f is RadarFrame =>
    Number.isFinite(f?.time) && typeof f?.path === 'string' && FRAME_PATH.test(f.path));
  const past = valid(d.radar?.past);
  const nowcast = valid(d.radar?.nowcast);
  return { host: d.host, frames: [...past, ...nowcast], pastCount: past.length };
}

export async function fetchRadarFrames(): Promise<{ host: string; frames: RadarFrame[]; pastCount: number }> {
  return parseRadarFrames(await fetchJson('https://api.rainviewer.com/public/weather-maps.json'));
}

/** "-2h", "-50 min": how far back the timeline goes from the latest observed frame. */
export function formatSpan(seconds: number): string {
  const min = Math.round(seconds / 60);
  return min >= 60 && min % 60 === 0 ? `-${min / 60}h` : `-${min} min`;
}

/** Age of the latest observed frame; stale if the radar is late (normally one every 10 min). */
export function radarAge(latestTime: number, now = Date.now()): { label: string; stale: boolean } {
  const min = Math.max(0, Math.round((now / 1000 - latestTime) / 60));
  return { label: min < 1 ? 'adesso' : `${min} min fa`, stale: min > 30 };
}
