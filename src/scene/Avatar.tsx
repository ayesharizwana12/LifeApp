import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path, Rect } from 'react-native-svg';
import type { Avatar as Config } from '@/domain/avatar';
import { mix, useTheme } from '@/theme';

const dark = (h: string, t = 0.22) => mix(h, '#120A12', t);
const light = (h: string, t = 0.18) => mix(h, '#FFF6E8', t);

function HairBack({ a }: { a: Config }) {
  const h = a.hairColor;
  switch (a.hair) {
    case 'long': return <Path d="M58 84c0-34 18-54 42-54s42 20 42 54c0 26 6 48 12 70H46c6-22 12-44 12-70Z" fill={dark(h, 0.3)} />;
    case 'waves': return <Path d="M56 86c-2-36 18-56 44-56s46 20 44 56c0 14 6 20 4 34-2 12-12 18-22 16H74c-10 2-20-4-22-16-2-14 4-20 4-34Z" fill={dark(h, 0.3)} />;
    case 'bob': return <Path d="M58 86c-2-36 18-56 42-56s44 20 42 56c0 14 2 26-4 34H62c-6-8-4-20-4-34Z" fill={dark(h, 0.3)} />;
    case 'curls': return <G fill={dark(h, 0.25)}>{[[62, 70, 17], [54, 92, 16], [60, 114, 15], [138, 70, 17], [146, 92, 16], [140, 114, 15], [80, 44, 19], [104, 38, 20], [126, 50, 18]].map(([x, y, r]) => <Circle key={`${x}-${y}`} cx={x} cy={y} r={r} />)}</G>;
    case 'bun': return <Circle cx={100} cy={27} r={16} fill={dark(h, 0.15)} />;
    default: return null;
  }
}
function HairFront({ a }: { a: Config }) {
  const h = a.hairColor;
  switch (a.hair) {
    case 'crop': return <Path d="M64 78c-1-26 13-42 36-42s37 16 36 42c-3-10-6-16-10-20-16-5-36-5-52 0-4 4-7 10-10 20Z" fill={h} />;
    case 'short': return <Path d="M62 82c-4-32 14-50 40-50 24 0 40 16 36 50-3-9-6-15-11-20-14 2-30-2-40-10-6 10-18 14-25 30Z" fill={h} />;
    case 'curls': return <G fill={h}>{[[72, 60, 13], [88, 50, 14], [106, 48, 14], [123, 55, 13], [133, 68, 10]].map(([x, y, r]) => <Circle key={x} cx={x} cy={y} r={r} />)}</G>;
    default: return <Path d="M61 90c-4-38 14-58 39-58s43 20 39 58c-4-16-12-27-24-34-14 12-34 16-46 18-4 4-6 9-8 16Z" fill={h} />;
  }
}
function Cover({ a }: { a: Config }) {
  const c = a.coverColor;
  switch (a.cover) {
    case 'hijab': return (
      <G>
        <Path fillRule="evenodd" d="M50 92c-3-42 20-66 50-66s53 24 50 66c-1 20 2 34 12 50-14 20-38 30-62 30s-48-10-62-30c10-16 13-30 12-50ZM100 46c-23 0-35 17-35 42 0 27 15 47 35 47s35-20 35-47c0-25-12-42-35-42Z" fill={c} />
        <Path d="M60 122c10 18 28 28 48 28 16 0 28-6 38-18" stroke={dark(c)} strokeWidth={2.500} fill="none" strokeLinecap="round" />
        <Path d="M52 138c16 16 40 22 62 18" stroke={dark(c)} strokeWidth={2.500} fill="none" strokeLinecap="round" />
        <Path d="M70 54c8-12 18-17 30-17s23 5 30 17" stroke={light(c)} strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.7} />
      </G>
    );
    case 'draped': return (
      <G>
        <Path fillRule="evenodd" d="M46 150c6-20 6-38 5-58-2-40 18-66 49-66s51 26 49 66c-1 20 0 38 7 58l-22 14c-4-22 2-46 0-72-2-24-14-37-34-37S68 68 66 92c-2 26 4 50 0 72l-20-14Z" fill={c} />
        <Path d="M56 98c2-34 18-58 44-58s42 24 44 58" stroke={light(c)} strokeWidth={2.500} fill="none" opacity={0.6} />
        <Path d="M56 150c12 10 34 20 62 14 14-3 26-8 36-16l6 14c-14 14-38 24-62 22-20-2-36-12-46-22l4-12Z" fill={dark(c, 0.12)} />
      </G>
    );
    case 'cap': return <G><Path d="M62 66c0-24 16-38 38-38s38 14 38 38c-24-8-52-8-76 0Z" fill={c} /><Path d="M62 66c24-8 52-8 76 0v-9c-24-8-52-8-76 0v9Z" fill={dark(c, 0.15)} /></G>;
    case 'beanie': return <G><Path d="M60 68c-2-30 16-46 40-46s42 16 40 46c-26-7-54-7-80 0Z" fill={c} /><Path d="M58 72c0-6 2-12 4-14 24-7 52-7 76 0 2 2 4 8 4 14-26-7-58-7-84 0Z" fill={dark(c, 0.15)} /></G>;
    default: return null;
  }
}
function Outfit({ a }: { a: Config }) {
  const c = a.outfitColor;
  const body = 'M18 230c2-40 20-62 54-70l28 6 28-6c34 8 52 30 54 70H18Z';
  switch (a.outfit) {
    case 'abaya': return <G><Path d={body} fill={c} /><Path d="M100 166v64" stroke={light(c, 0.35)} strokeWidth={2} /><Path d="M76 160c6 12 14 18 24 18s18-6 24-18" stroke={light(c, 0.35)} strokeWidth={3} fill="none" /></G>;
    case 'kameez': return <G><Path d={body} fill={c} /><Path d="M88 164v40h24v-40l-12 6-12-6Z" fill={light(c, 0.3)} />{[178, 188, 198].map(y => <Circle key={y} cx={100} cy={y} r={1.800} fill={dark(c, 0.4)} />)}</G>;
    case 'hoodie': return <G><Path d="M56 166c10-14 78-14 88 0 2 12-18 26-44 26s-46-14-44-26Z" fill={dark(c, 0.25)} /><Path d={body} fill={c} /><Path d="M64 162c8 18 20 26 36 26s28-8 36-26" stroke={dark(c, 0.25)} strokeWidth={5} fill="none" strokeLinecap="round" /><Path d="M88 188v22M112 188v22" stroke={light(c, 0.5)} strokeWidth={2.500} strokeLinecap="round" /></G>;
    case 'collar': return <G><Path d={body} fill={c} /><Path d="M78 158l22 24-16 12-14-30 8-6ZM122 158l-22 24 16 12 14-30-8-6Z" fill={light(c, 0.35)} /><Path d="M100 184v46" stroke={dark(c, 0.25)} strokeWidth={2} /></G>;
    default: return <G><Path d={body} fill={c} /><Path d="M72 158c6 14 16 20 28 20s22-6 28-20l6 3c-6 18-18 27-34 27s-28-9-34-27l6-3Z" fill={dark(c, 0.18)} />{[0, 1, 2].map(i => <Path key={i} d={`M${34 - i * 4} ${202 + i * 10}c40 8 92 8 ${132 + i * 8} 0`} stroke={dark(c, 0.12)} strokeWidth={2} fill="none" />)}</G>;
  }
}

/** The figure is one fixed build for everyone. It never changes with weight, exercise or missed goals. */
export function AvatarFigure({ a }: { a: Config }) {
  const s = a.skin, ink = '#2A1A1C';
  const hidden = a.cover === 'hijab' || a.cover === 'draped';
  const capped = a.cover === 'cap' || a.cover === 'beanie';
  return (
    <G>
      {!hidden && !(capped && a.hair === 'bun') ? <HairBack a={a} /> : null}
      <Outfit a={a} />
      <Path d="M84 124h32v34c0 10-8 17-16 17s-16-7-16-17v-34Z" fill={dark(s, 0.16)} />
      {!hidden ? <G fill={s}><Ellipse cx={63} cy={94} rx={6} ry={9} /><Ellipse cx={137} cy={94} rx={6} ry={9} /></G> : null}
      <Path d="M64 84c0-28 14-42 36-42s36 14 36 42c0 30-16 54-36 54S64 114 64 84Z" fill={s} />
      <Path d="M100 42c22 0 36 14 36 42 0 30-16 54-36 54 14-12 22-30 22-54s-8-36-22-42Z" fill={dark(s, 0.08)} opacity={0.6} />
      <Circle cx={78} cy={104} r={8} fill="#D9614F" opacity={0.16} /><Circle cx={122} cy={104} r={8} fill="#D9614F" opacity={0.16} />
      {a.beard !== 'none' ? <Path d={a.beard === 'full' ? 'M64 92c1 34 16 54 36 54s35-20 36-54c-4 12-10 18-18 19-6-4-30-4-36 0-8-1-14-7-18-19Z' : 'M66 100c4 24 16 39 34 39s30-15 34-39c-4 8-9 12-16 13-6-4-30-4-36 0-7-1-12-5-16-13Z'} fill={a.hairColor} opacity={a.beard === 'full' ? 1 : 0.75} /> : null}
      <Path d="M76 78c4-4 10-4 14-1M110 77c4-3 10-3 14 1" stroke={dark(a.hairColor, 0.2)} strokeWidth={3} fill="none" strokeLinecap="round" />
      {a.face === 'bright'
        ? <Path d="M78 91c2-5 9-5 11 0M111 91c2-5 9-5 11 0" stroke={ink} strokeWidth={3} fill="none" strokeLinecap="round" />
        : <G><Path d="M76 90c3-6 11-6 14 0-3 4-11 4-14 0ZM110 90c3-6 11-6 14 0-3 4-11 4-14 0Z" fill="#FFFDFA" /><Circle cx={83.500} cy={89.500} r={3.600} fill={ink} /><Circle cx={116.500} cy={89.500} r={3.600} fill={ink} /><Path d="M75 90c3-7 12-7 15-1M110 89c3-6 12-6 15 1" stroke={ink} strokeWidth={2} fill="none" strokeLinecap="round" /></G>}
      <Path d="M100 92c-2 6-4 9-3 12 1 2 4 2 6 1" stroke={dark(s, 0.35)} strokeWidth={2} fill="none" strokeLinecap="round" />
      {a.face === 'calm' ? <Path d="M91 119c6 3 12 3 18 0" stroke={dark(s, 0.55)} strokeWidth={2.500} fill="none" strokeLinecap="round" />
        : a.face === 'smile' ? <Path d="M88 116c7 8 17 8 24 0" stroke={dark(s, 0.55)} strokeWidth={2.800} fill="none" strokeLinecap="round" />
        : <Path d="M87 115c8 2 18 2 26 0-2 9-7 13-13 13s-11-4-13-13Z" fill="#FFFDFA" stroke={dark(s, 0.55)} strokeWidth={2} strokeLinejoin="round" />}
      {!hidden ? <HairFront a={a} /> : null}
      <Cover a={a} />
      {a.extra !== 'none' ? <G stroke={ink} strokeWidth={2.500} fill="none">{a.extra === 'glasses' ? <G><Rect x={71} y={81} width={24} height={18} rx={6} /><Rect x={105} y={81} width={24} height={18} rx={6} /></G> : <G><Circle cx={83} cy={90} r={12} /><Circle cx={117} cy={90} r={12} /></G>}<Path d="M95 88c3-2 7-2 10 0" /></G> : null}
    </G>
  );
}

export function AvatarBust({ a, size, label }: { a: Config; size: number; label?: string }) {
  return <Svg width={size} height={size * 1.1} viewBox="0 0 200 220" role="img" aria-label={label} accessibilityLabel={label}><AvatarFigure a={a} /></Svg>;
}
export function AvatarBadge({ a, size = 44, name }: { a: Config; size?: number; name?: string }) {
  const { c } = useTheme();
  const id = `b${a.skin.slice(1)}${a.outfitColor.slice(1)}${size}`;
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200" role="img" aria-label={name ? `${name}'s avatar` : 'Avatar'}>
      <Defs><ClipPath id={id}><Circle cx={100} cy={100} r={100} /></ClipPath></Defs>
      <Circle cx={100} cy={100} r={100} fill={c.tint} />
      <G clipPath={`url(#${id})`}><G transform="translate(-4 -2) scale(1.04)"><AvatarFigure a={a} /></G></G>
    </Svg>
  );
}
