import type { City } from '../domain/types';

/** City given in the URL (?lat=..&lon=..&name=..), for shareable links and bookmarks. */
export function getUrlCity(search = window.location.search): City | null {
  const p = new URLSearchParams(search);
  const lat = Number(p.get('lat')), lon = Number(p.get('lon'));
  if (!p.has('lat') || !p.has('lon') || !Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  return { name: cleanName(p.get('name')) || `${lat.toFixed(2)}, ${lon.toFixed(2)}`, lat, lon };
}

const MAX_NAME = 60;

/**
 * The name comes from a link anyone can craft and is shown as a title:
 * no control characters and a city-name length, so a link cannot
 * smuggle long messages ("call this number…") into the page.
 */
function cleanName(raw: string | null): string {
  // eslint-disable-next-line no-control-regex
  const name = (raw ?? '').replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩]/g, '').trim();
  return name.length > MAX_NAME ? `${name.slice(0, MAX_NAME - 1)}…` : name;
}

export function cityUrlSearch(c: City): string {
  return '?' + new URLSearchParams({ lat: c.lat.toFixed(4), lon: c.lon.toFixed(4), name: c.name }).toString();
}

/** Updates the URL without adding history entries. */
export function setUrlCity(c: City): void {
  const search = cityUrlSearch(c);
  if (window.location.search !== search) {
    window.history.replaceState(null, '', window.location.pathname + search + window.location.hash);
  }
}
