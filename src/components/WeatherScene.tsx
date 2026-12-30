import type { ReactNode } from 'react';
import type { DayPhase, Scene, SceneKind } from '../domain/scene';

type Tone = 'clear' | 'grey' | 'dark' | 'snow' | 'fog';
type Light = 'day' | 'edge' | 'night';
interface Colours { sky: [string, string, string]; mountains: string; hills: string; ground: string; water: string }

const c = (top: string, middle: string, horizon: string, mountains: string, hills: string, ground: string, water: string): Colours =>
  ({ sky: [top, middle, horizon], mountains, hills, ground, water });

const COLOURS: Record<Light, Record<Tone, Colours>> = {
  day: {
    clear: c('#23678f', '#377896', '#a9d0cf', '#5f8ba0', '#5c9a78', '#417a5c', '#6fb0c2'),
    grey: c('#445d69', '#566e78', '#93a5a8', '#647b84', '#56796b', '#3f6153', '#7f979f'),
    dark: c('#262f42', '#3a4356', '#6b7484', '#444f60', '#3a5650', '#2a443f', '#4f6070'),
    snow: c('#4a6377', '#5d7789', '#b3c3cc', '#8ea3b1', '#cfdce3', '#eef4f6', '#a5bccb'),
    fog: c('#56666b', '#647478', '#a3aeae', '#82908f', '#75887f', '#5b7167', '#94a3a5'),
  },
  edge: {
    clear: c('#34426f', '#7d5275', '#e39a63', '#6f506f', '#54536a', '#343f4e', '#c08478'),
    grey: c('#3c4459', '#655a6c', '#a98b84', '#615a6b', '#4d5560', '#353f48', '#8d7c82'),
    dark: c('#232a3e', '#40405a', '#79687a', '#454459', '#3a4150', '#28313c', '#5d5a70'),
    snow: c('#44506f', '#78688a', '#d3a9a0', '#87809a', '#b7b3c6', '#d9d5e0', '#a99bb0'),
    fog: c('#4b5264', '#6d6675', '#ab9a99', '#7f7881', '#6d6f76', '#525960', '#958b92'),
  },
  night: {
    clear: c('#0b1530', '#17254a', '#34507a', '#22355a', '#1b3a44', '#122a30', '#2b4a70'),
    grey: c('#1a2530', '#263541', '#435663', '#2a3b48', '#20383a', '#15292b', '#344a58'),
    dark: c('#0f121e', '#1c2131', '#383f52', '#232938', '#1b2c30', '#111f22', '#2a3444'),
    snow: c('#1a283a', '#2b3d52', '#5a7085', '#43586e', '#8397a8', '#aebdc9', '#4d667e'),
    fog: c('#232d33', '#354147', '#5f6d71', '#46545a', '#3b4c4b', '#293837', '#4f5e63'),
  },
};

const TONE: Record<SceneKind, Tone> = {
  clear: 'clear', partly: 'clear', wind: 'clear', cloudy: 'grey', rain: 'grey', storm: 'dark', snow: 'snow', fog: 'fog',
};
const LIGHT: Record<DayPhase, Light> = { dawn: 'edge', day: 'day', dusk: 'edge', night: 'night' };

// The drawing is 372 wide, but it extends on both sides (from -320 to 700) for wider screens.
const STARS = [
  [212, 28], [238, 92], [256, 40], [330, 24], [352, 96], [224, 132], [318, 126], [190, 60],
  [-120, 40], [-200, 90], [-60, 24], [-260, 30], [430, 40], [500, 88], [560, 30], [620, 70],
];
const FAR_TREES = [[36, 262, 0.42], [56, 260, 0.5], [150, 259, 0.45], [172, 256, 0.55], [338, 250, 0.5], [-150, 250, 0.5], [460, 254, 0.5]];
const NEAR_TREES = [
  [232, 304, 0.95], [336, 304, 1.15], [362, 308, 0.8], [-40, 316, 1.1], [-90, 312, 0.8], [430, 306, 1], [480, 310, 1.2], [-220, 312, 1.1],
];
const FLOWERS: [number, number, string][] = [
  [30, 326, '#f7c873'], [52, 334, '#f3efe6'], [78, 322, '#e58a7b'], [128, 332, '#f7c873'], [158, 322, '#f3efe6'], [186, 335, '#e58a7b'],
  [214, 324, '#f7c873'], [300, 330, '#f3efe6'], [330, 336, '#e58a7b'], [-100, 328, '#f7c873'], [470, 332, '#f3efe6'],
];
const RIPPLES = [[60, 288, 0], [118, 284, 0.6], [160, 291, 1.2], [90, 295, 0.9]];
const LEAVES = [[226, 0], [250, 0.9], [272, 1.7], [238, 2.1]];

const Cloud = ({ x, y, size, opacity }: { x: number; y: number; size: number; opacity: number }) => (
  <g className="scene-drift" opacity={opacity}>
    <path transform={`translate(${x} ${y}) scale(${size})`} fill="#fff" d="M18 40h62a17 17 0 0 0 2-34A25 25 0 0 0 36 2 19 19 0 0 0 18 40Z" />
  </g>
);

const Tree = ({ at: [x, y, size], colour, snow, wind }: { at: number[]; colour: string; snow: boolean; wind: boolean }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <g className={wind ? 'scene-sway' : undefined}>
      <path d="M0 0v-12" stroke="#4a372c" strokeWidth="5" />
      <path fill={colour} d="M-17-9 0-34 17-9ZM-14-24 0-47 14-24ZM-10-38 0-58 10-38Z" />
      {snow && <path fill="#fff" d="M-6.500-48 0-58 6.500-48 2-50-2-47ZM-10-30.500-4-40 4-40 10-30.500 4-33-2-30ZM-12.500-15.500-6-25 6-25 12.500-15.500 5-18-3-15Z" />}
    </g>
  </g>
);

function Landscape({ scene: { kind, phase, sun, feelsLike }, colours }: { scene: Scene; colours: Colours }) {
  const night = phase === 'night', edge = LIGHT[phase] === 'edge';
  const open = kind === 'clear' || kind === 'partly' || kind === 'wind';
  const snow = kind === 'snow', wind = kind === 'wind', fog = kind === 'fog', storm = kind === 'storm';
  const wet = kind === 'rain' || storm;
  const windowsLit = night || edge || storm || fog;
  const tree = snow ? (night ? '#28464d' : '#3f6b62') : night ? '#0d2226' : edge ? '#27333f' : storm ? '#203a35' : open ? '#2f6650' : '#30544a';
  const mist = night ? '#8f9ea2' : '#e4eaea';
  const window = windowsLit ? '#ffd27a' : '#7d9aa5';
  const cloudOpacity = night ? 0.2 : storm ? 0.28 : 0.5;
  const sunX = 222 + sun * 112, sunY = 142 - Math.sin(Math.PI * sun) * 88;
  const fogBank = (y: number, opacity: number) => (
    <rect className="scene-drift" x="-340" y={y} width="1060" height="58" fill="url(#scene-mist)" opacity={opacity} />
  );

  return (
    <svg className="scene-layer" viewBox="0 0 372 348" preserveAspectRatio="xMidYMax meet">
      <defs>
        <radialGradient id="scene-glow">
          <stop offset="0" stopColor="#ffd27a" stopOpacity=".55" />
          <stop offset="1" stopColor="#ffd27a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="scene-mist" x2="0" y2="1">
          <stop offset="0" stopColor={mist} stopOpacity="0" />
          <stop offset=".5" stopColor={mist} />
          <stop offset="1" stopColor={mist} stopOpacity="0" />
        </linearGradient>
      </defs>

      {night && open && STARS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 1.2 : 2} fill="#fff" />)}
      {open && (night
        ? <path fill="#f4e7c0" d="M312 88a26 26 0 1 1-24-40 21 21 0 0 0 24 40Z" />
        : <><circle cx={sunX} cy={sunY} r="62" fill="url(#scene-glow)" /><circle cx={sunX} cy={sunY} r="27" fill={edge ? '#ffc27a' : '#f9d27f'} /></>)}
      {kind === 'clear' && !night && (
        <path d="M206 112q6-7 11 0 5-7 11 0M236 92q5-6 9 0 4-6 9 0M196 86q4-5 8 0 4-5 8 0" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity=".8" />
      )}
      {(kind === 'partly' || wind) && (
        <><Cloud x={262} y={84} size={0.95} opacity={night ? 0.3 : 0.9} /><Cloud x={196} y={34} size={0.6} opacity={night ? 0.2 : 0.6} /></>
      )}
      {(kind === 'cloudy' || wet || snow) && (
        <>
          <Cloud x={226} y={24} size={1.3} opacity={cloudOpacity} />
          <Cloud x={180} y={76} size={0.85} opacity={cloudOpacity * 0.75} />
          <Cloud x={300} y={92} size={0.8} opacity={cloudOpacity} />
          <Cloud x={420} y={40} size={1.3} opacity={cloudOpacity} />
          <Cloud x={-190} y={40} size={1.2} opacity={cloudOpacity * 0.7} />
        </>
      )}
      {storm && <path className="scene-bolt" fill="#ffd98a" d="m262 100-24 44h17l-12 42 38-54h-18l16-32Z" />}

      <path fill={colours.mountains} stroke={colours.mountains} strokeWidth="3" strokeLinejoin="round" d="M-320 250-240 200-180 238-100 226-30 240 60 234 130 238 190 200 225 176 262 205 300 158 345 200 390 180 450 225 520 190 600 235 700 200V348H-320Z" />
      <path fill="#fff" opacity={night ? 0.45 : 0.85} d="M300 157 320 177 311 175 304 185 296 177 288 184 281 181ZM225 175 240 188 231 186 225 192 218 186 211 185ZM520 189 537 200 526 199 520 206 512 199 503 202Z" />
      {fog && <>{fogBank(188, 0.7)}{fogBank(216, 0.6)}</>}

      <path fill={colours.hills} d="M-320 272Q-200 226-80 262T120 258 330 244 700 262V348H-320Z" />
      {FAR_TREES.map((at, i) => <Tree key={i} at={at} colour={tree} snow={snow} wind={wind} />)}
      <ellipse cx="96" cy="290" rx="128" ry="17" fill={colours.water} />
      <path d="M40 286h44M108 292h52M62 297h30" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity={night ? 0.25 : 0.5} />
      {wet && RIPPLES.map(([x, y, delay]) => (
        <ellipse key={x} className="scene-ripple" style={{ animationDelay: `-${delay}s` }} cx={x} cy={y} rx="15" ry="4" fill="none" stroke="#fff" strokeWidth="1.500" />
      ))}
      {fog && fogBank(238, 0.75)}

      <path fill={colours.ground} d="M-320 304Q-150 290 0 308T250 292 700 302V348H-320Z" />
      {feelsLike !== null && feelsLike < 10 && [0, 1.7, 3.4].map(delay => (
        <circle key={delay} className="scene-smoke" style={{ animationDelay: `-${delay}s` }} cx="298" cy="240" r="6" fill="#fff" />
      ))}
      <rect x="293" y="244" width="10" height="20" fill={night ? '#4a4342' : '#8c6a5c'} />
      <rect x="258" y="266" width="52" height="34" fill={night ? '#77706c' : edge ? '#b79a8c' : '#eee3d0'} />
      <path fill={snow ? '#f7fafb' : night ? '#4c2f30' : '#a8503d'} d="M250 269 284 241 318 269Z" />
      <rect x="279" y="280" width="11" height="20" fill="#6d4a3a" />
      <rect x="264" y="276" width="10" height="10" fill={window} />
      <rect x="295" y="276" width="10" height="10" fill={window} />
      {windowsLit && <circle cx="284" cy="282" r="58" fill="url(#scene-glow)" opacity=".7" />}
      {NEAR_TREES.map((at, i) => <Tree key={i} at={at} colour={tree} snow={snow} wind={wind} />)}
      {feelsLike !== null && feelsLike >= 15 && !night && !snow && !storm && FLOWERS.map(([x, y, colour]) => (
        <g key={x}><path d={`M${x} ${y}v8`} stroke="#2f5c46" strokeWidth="1.500" /><circle cx={x} cy={y} r="3" fill={colour} /></g>
      ))}
      {fog && fogBank(272, 0.55)}
    </svg>
  );
}

function Precipitation({ duration, children }: { duration: string; children: ReactNode }) {
  return (
    <svg className="scene-layer scene-fall">
      <defs><pattern id="scene-drops" width="80" height="80" patternUnits="userSpaceOnUse">{children}</pattern></defs>
      <g style={{ animationDuration: duration }}><rect x="-80" y="-80" width="1400" height="600" fill="url(#scene-drops)" /></g>
    </svg>
  );
}

function Foreground({ kind }: { kind: SceneKind }) {
  if (kind === 'rain' || kind === 'storm') return (
    <Precipitation duration={kind === 'storm' ? '.45s' : '.7s'}>
      <path d="M12 6l-4 16M52 0l-4 16M32 40l-4 16M72 46l-4 16" stroke="#d9edf3" strokeWidth="2" strokeLinecap="round" opacity=".6" />
    </Precipitation>
  );
  if (kind === 'snow') return (
    <Precipitation duration="5s">
      <g fill="#fff" opacity=".95">
        <circle cx="12" cy="14" r="2.600" /><circle cx="52" cy="6" r="1.800" /><circle cx="34" cy="46" r="2.200" /><circle cx="70" cy="60" r="2.800" />
      </g>
    </Precipitation>
  );
  if (kind === 'wind') return (
    <svg className="scene-layer">
      {LEAVES.map(([y, delay]) => (
        <g key={y} className="scene-leaf" style={{ animationDelay: `-${delay}s` }}>
          <path fill="#e2a04f" transform={`translate(0 ${y}) rotate(24)`} d="M0 0q9-9 18 0-9 9-18 0Z" />
        </g>
      ))}
    </svg>
  );
  return null;
}

/** Landscape that follows weather, time of day and temperature. Purely decorative: the text goes in `children`. */
export function WeatherScene({ scene, children }: { scene: Scene; children: ReactNode }) {
  const colours = COLOURS[LIGHT[scene.phase]][TONE[scene.kind]];
  const [top, middle, horizon] = colours.sky;
  return (
    <div className="scene" style={{ background: `linear-gradient(${top}, ${middle} 58%, ${horizon} 82%)` }}>
      <div aria-hidden="true">
        <Landscape scene={scene} colours={colours} />
        <Foreground kind={scene.kind} />
      </div>
      <div className="scene-text">{children}</div>
    </div>
  );
}
