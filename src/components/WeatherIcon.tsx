import type { ReactNode } from 'react';
import { weatherKind, type WeatherKind } from '../domain/weatherCodes';

const CLOUD = 'M7 18h10a4 4 0 0 0 .4-8A5.500 5.500 0 0 0 7 9.600 4.200 4.200 0 0 0 7 18Z';
const HIGH_CLOUD = 'M7 15h10a3.500 3.500 0 0 0 .4-7A5.500 5.500 0 0 0 7 7.300 3.900 3.900 0 0 0 7 15Z';
const SUN = 'M12 16.200a4.200 4.200 0 1 0 0-8.400 4.200 4.200 0 0 0 0 8.400ZM12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M18.400 5.600 17 7M7 17l-1.400 1.400';
const MOON = 'M19 14.500A7.500 7.500 0 1 1 10 5a6 6 0 0 0 9 9.500Z';
const SMALL_SUN = 'M13 6.500a3.500 3.500 0 0 1 6 3.500M16 2v1.500M21.500 7H20M20 3.500l-1 1';
const SMALL_MOON = 'M20 8.500A4 4 0 1 1 15.500 3a3.200 3.200 0 0 0 4.500 5.500Z';

function shape(kind: WeatherKind, night: boolean): ReactNode {
  switch (kind) {
    case 'clear': return <path className="icon-sun" d={night ? MOON : SUN} />;
    case 'partly': return (
      <>
        <path className="icon-sun" d={night ? SMALL_MOON : SMALL_SUN} />
        <path transform="translate(-1 2)" d={CLOUD} />
      </>
    );
    case 'cloudy': return <path d={CLOUD} />;
    case 'fog': return <path d="M4 8h13M7 12h13M4 16h11" />;
    case 'snow': return <><path d={HIGH_CLOUD} /><path className="icon-rain" d="M8 19h.01M12 21h.01M16 19h.01M12 18h.01" /></>;
    case 'storm': return <><path d={HIGH_CLOUD} /><path className="icon-sun" d="m13 14-3 4h4l-2 4" /></>;
    case 'rain': return <><path d={HIGH_CLOUD} /><path className="icon-rain" d="m8 18-1 3M12.500 18l-1 3M17 18l-1 3" /></>;
  }
}

interface Props {
  code: number | null;
  night?: boolean;
  /** Position and size, when nested inside another SVG. */
  x?: number; y?: number; size?: number;
}

export function WeatherIcon({ code, night = false, x, y, size }: Props) {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" x={x} y={y} width={size} height={size} aria-hidden="true">
      {shape(weatherKind(code), night)}
    </svg>
  );
}
