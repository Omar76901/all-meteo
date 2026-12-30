import L from 'leaflet';
import { useEffect, useRef, useState } from 'react';
import { fetchRadarFrames, formatSpan, radarAge, type RadarFrame } from '../api/rainviewer';
import { formatTime } from '../domain/timeUtils';
import { startAutoRefresh } from '../state/autoRefresh';
import { useI18n } from '../state/i18n';
import { useTheme, type Theme } from '../state/theme';
import { Icon } from './Icon';

/** RainViewer publishes a new frame every 10 minutes. */
const RADAR_REFRESH_MS = 10 * 60 * 1000;

/** CARTO now requires an API key: the Esri Gray Canvas basemaps are keyless and come in dark and light. */
const esriUrl = (theme: Theme, layer: 'Base' | 'Reference') =>
  `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_${theme === 'light' ? 'Light' : 'Dark'}_Gray_${layer}/MapServer/tile/{z}/{y}/{x}`;

interface Props { lat: number; lon: number; timezone: string | null }

export function RadarMap({ lat, lon, timezone }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.CircleMarker | null>(null);
  const layersRef = useRef<L.TileLayer[]>([]);
  const baseRef = useRef<L.TileLayer | null>(null);
  const labelsRef = useRef<L.TileLayer | null>(null);
  const { t, lang } = useI18n();
  const { theme } = useTheme();
  const [frames, setFrames] = useState<RadarFrame[]>([]);
  const [pastCount, setPastCount] = useState(0);
  const [frameIdx, setFrameIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [error, setError] = useState(false);
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, { zoomControl: false, maxZoom: 12 }).setView([lat, lon], 7);
    baseRef.current = L.tileLayer(esriUrl(theme, 'Base'), {
      attribution: 'Tiles &copy; Esri, HERE, Garmin, &copy; OpenStreetMap', maxNativeZoom: 16, maxZoom: 12,
    }).addTo(map);
    // labels above the radar, so city names stay readable
    map.createPane('labels').style.zIndex = '450';
    map.getPane('labels')!.style.pointerEvents = 'none';
    labelsRef.current = L.tileLayer(esriUrl(theme, 'Reference'), {
      pane: 'labels', maxNativeZoom: 16, maxZoom: 12,
    }).addTo(map);
    markerRef.current = L.circleMarker([lat, lon], {
      radius: 7, color: '#ffffff', weight: 2, fillColor: '#d9732b', fillOpacity: 1,
    }).addTo(map);
    mapRef.current = map;

    return () => { map.remove(); mapRef.current = null; markerRef.current = null; layersRef.current = []; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    baseRef.current?.setUrl(esriUrl(theme, 'Base'));
    labelsRef.current?.setUrl(esriUrl(theme, 'Reference'));
  }, [theme]);

  useEffect(() => {
    let cancelled = false;
    let lastLoad = 0;
    const fetchFrames = () => fetchRadarFrames()
      .then(({ host, frames, pastCount }) => {
        const map = mapRef.current;
        if (cancelled || !map) return;
        layersRef.current.forEach(l => l.remove());
        layersRef.current = frames.map(f =>
          // RainViewer only serves tiles up to zoom 7: beyond that Leaflet upscales them
          L.tileLayer(`${host}${f.path}/256/{z}/{x}/{y}/2/1_1.png`, { opacity: 0, maxNativeZoom: 7, maxZoom: 12 }).addTo(map));
        setFrames(frames);
        setPastCount(pastCount);
        setNow(Date.now());
        setFrameIdx(Math.max(0, pastCount - 1));
        setError(false);
      })
      // if a refresh fails, the frames already loaded stay
      .catch(() => { if (!cancelled && layersRef.current.length === 0) setError(true); });
    const load = () => { lastLoad = Date.now(); void fetchFrames(); };
    load();
    const stopRefresh = startAutoRefresh(load, RADAR_REFRESH_MS, () => lastLoad);
    const tick = setInterval(() => setNow(Date.now()), 60_000);
    return () => { cancelled = true; stopRefresh(); clearInterval(tick); };
  }, []);

  useEffect(() => {
    mapRef.current?.setView([lat, lon]);
    markerRef.current?.setLatLng([lat, lon]);
  }, [lat, lon]);

  useEffect(() => {
    layersRef.current.forEach((l, i) => l.setOpacity(i === frameIdx ? 0.75 : 0));
  }, [frameIdx, frames]);

  useEffect(() => {
    if (!playing || frames.length === 0) return;
    const id = setInterval(() => setFrameIdx(i => (i + 1) % frames.length), 600);
    return () => clearInterval(id);
  }, [playing, frames.length]);

  useEffect(() => {
    // the container must be measured again after resizing
    const timer = setTimeout(() => mapRef.current?.invalidateSize(), 50);
    return () => clearTimeout(timer);
  }, [expanded]);

  const frame = frames[frameIdx];
  const frameLabel = frame ? formatTime(new Date(frame.time * 1000).toISOString(), timezone, lang) : '…';
  const latest = pastCount > 0 ? frames[pastCount - 1] : undefined;
  const age = latest ? radarAge(latest.time, now) : null;

  return (
    <section className={`wide radar ${expanded ? 'is-expanded' : ''}`}>
      <div className="radar-head">
        <h2>{t.radar.title}</h2>
        <p className="muted">
          {error ? t.radar.unavailable : frameLabel}
          {age && !error && (
            <span className={age.stale ? 'is-late' : undefined}>
              {', '}{t.radar.latest} {age.minutes < 1 ? t.radar.justNow : t.radar.minutesAgo(age.minutes)}{age.stale && ` ${t.radar.late}`}
            </span>
          )}
        </p>
        {!error && (
          <button onClick={() => setPlaying(p => !p)} aria-label={playing ? t.radar.pause : t.radar.play} className="btn btn-icon">
            <Icon name={playing ? 'pause' : 'play'} />
          </button>
        )}
        <button onClick={() => setExpanded(e => !e)} aria-label={expanded ? t.radar.close : t.radar.expand} className="btn btn-icon">
          <Icon name={expanded ? 'close' : 'expand'} />
        </button>
      </div>
      <div className="radar-map">
        <div ref={containerRef} className="radar-canvas" />
        {!expanded && !error && <button aria-label={t.radar.fullscreen} className="radar-open" onClick={() => setExpanded(true)} />}
        {error && <p className="radar-error">{t.radar.unavailableLong}</p>}
      </div>
      {!error && frames.length > 0 && (
        <div className="radar-timeline">
          <input
            type="range"
            min={0}
            max={frames.length - 1}
            step={1}
            value={frameIdx}
            aria-label={t.radar.timeline}
            onChange={e => { setPlaying(false); setFrameIdx(Number(e.target.value)); }}
          />
          <div>
            <span>{latest ? formatSpan(latest.time - frames[0].time) : ''}</span>
            <span>{frameIdx < pastCount ? t.radar.observed : t.radar.forecast}</span>
            <span>{frames.length > pastCount ? '+30min' : t.radar.now}</span>
          </div>
        </div>
      )}
    </section>
  );
}
