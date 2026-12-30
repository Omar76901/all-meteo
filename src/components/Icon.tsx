/** Interface icons, drawn on a 24×24 grid and coloured by the surrounding text. */
const PATHS = {
  refresh: 'M20 11a8 8 0 1 0-2 6M20 4v7h-7',
  pin: 'M12 21s-7-6.200-7-11.500a7 7 0 0 1 14 0C19 14.800 12 21 12 21ZM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z',
  star: 'm12 3.500 2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900-4.300-4.100 5.900-.8Z',
  sun: 'M12 16.200a4.200 4.200 0 1 0 0-8.400 4.200 4.200 0 0 0 0 8.400ZM12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M18.400 5.600 17 7M7 17l-1.400 1.400',
  moon: 'M19 14.500A7.500 7.500 0 1 1 10 5a6 6 0 0 0 9 9.500Z',
  system: 'M4 5h16v11H4ZM9 20h6M12 16v4',
  play: 'M8 5v14l11-7Z',
  pause: 'M8 5v14M16 5v14',
  expand: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  close: 'm6 6 12 12M18 6 6 18',
  chevron: 'm6 9 6 6 6-6',
  alert: 'M12 4 2.500 20h19ZM12 10v4.500M12 17.300v.1',
  arrow: 'M12 20V4M6 10l6-6 6 6',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = '', filled = false }: { name: IconName; className?: string; filled?: boolean }) {
  return (
    <svg className={`icon ${className}`} viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
