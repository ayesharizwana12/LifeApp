import { useEffect, type ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { mix, useTheme, type Decoration, type Phase, type Theme } from '@/theme';

/** Windows of the house, in the order they light up: ground floor first, attic last. */
export const WINDOWS: [number, number, number, number][] = [[252, 176, 11, 14], [272, 176, 11, 14], [312, 176, 11, 14], [332, 176, 11, 14], [262, 152, 10, 13], [282, 152, 10, 13], [312, 152, 10, 13], [291, 126, 8, 10]];
const STARS = [[30, 30], [74, 52], [118, 22], [160, 60], [205, 34], [246, 58], [300, 26], [352, 46], [382, 20], [52, 84], [330, 78]];

/**
 * The one large illustrated moment in the app. The hour sets the sky, the theme sets the season, and each
 * finished action lights a window. Nothing ever goes dark, breaks or looks sad because something was not done.
 */
export function Scene({ lit = 0, height = 280, theme: given, phase: givenPhase, children, still }: { lit?: number; height?: number; theme?: Theme; phase?: Phase; children?: ReactNode; still?: boolean }) {
  const t = useTheme();
  const theme = given ?? t.theme, phase = givenPhase ?? t.phase;
  const { width } = useWindowDimensions();
  const { sky, hills, decoration, decorationColors } = theme.scene;
  const [top, mid, low] = sky[phase];
  const shade = phase === 'night' ? 0.62 : phase === 'dusk' ? 0.3 : phase === 'dawn' ? 0.1 : 0;
  const [far, near, front] = hills.map((h, i) => mix(h, top, shade * (1 - i * 0.12))) as [string, string, string];
  const wall = mix('#E9E1D6', top, shade * 0.8), roof = mix(front, '#1A1420', 0.35);
  const lampOn = '#FFD27A', lampOff = mix(wall, '#24313A', phase === 'day' ? 0.55 : 0.65);
  const id = `${theme.id}-${phase}`;
  return (
    <View style={{ height, overflow: 'hidden', backgroundColor: mid }}>
      <Svg width="100%" height={height} viewBox="0 0 400 260" preserveAspectRatio={height > width * 0.65 ? "xMaxYMax slice" : "xMidYMax slice"} role="img" aria-label={`Your home on the hill at ${phase === 'day' ? 'daytime' : phase}, with ${lit} of ${WINDOWS.length} windows lit`}>
        <Defs>
          <LinearGradient id={`sky-${id}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={top} /><Stop offset="0.6" stopColor={mid} /><Stop offset="1" stopColor={low} /></LinearGradient>
          <RadialGradient id={`glow-${id}`} cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor={lampOn} stopOpacity="0.55" /><Stop offset="1" stopColor={lampOn} stopOpacity="0" /></RadialGradient>
        </Defs>
        <Rect width={400} height={260} fill={`url(#sky-${id})`} />
        {phase === 'night' ? STARS.map(([x, y], i) => <Circle key={i} cx={x} cy={y} r={i % 3 ? 0.9 : 1.500} fill="#FFFFFF" opacity={0.8} />) : null}
        {phase === 'night' || theme.id === 'ramadan'
          ? <Path d="M338 40a17 17 0 1 0 15 25 14 14 0 0 1-15-25Z" fill="#FBEFCF" opacity={phase === 'day' ? 0.6 : 1} />
          : <Circle cx={phase === 'day' ? 330 : 214} cy={phase === 'day' ? 52 : 142} r={phase === 'day' ? 17 : 24} fill="#FFF3D6" opacity={0.92} />}
        {phase !== 'night' ? <G fill="#FFFFFF" opacity={0.35}><Ellipse cx={120} cy={92} rx={48} ry={5} /><Ellipse cx={158} cy={98} rx={34} ry={4} /><Ellipse cx={356} cy={104} rx={42} ry={4.500} /></G> : null}
        <Path d="M0 168c34-10 54-44 84-44 26 0 36 28 62 28s44-46 78-46c36 0 50 40 86 42 34 2 54-24 90-30v142H0V168Z" fill={mix(far, low, 0.35)} />
        <Path d="M0 190c40-20 86-26 128-12 40 13 66 6 104-6 58-18 112-14 168 8v80H0v-70Z" fill={near} />
        {decoration === 'gulls' ? <G><Path d="M0 206c60-10 140-10 210 0 70 9 130 6 190-2v56H0v-54Z" fill={mix('#2C7F8E', top, shade * 0.7)} /><Path d="M20 218h54M120 214h40M60 228h70" stroke="#FFFFFF" strokeWidth={1.500} opacity={0.4} strokeLinecap="round" /></G> : null}
        <Tree x={214} y={196} s={1} color={mix(front, near, 0.25)} kind={decoration} blossom={decorationColors} />
        <Tree x={372} y={198} s={1.250} color={mix(front, near, 0.15)} kind={decoration} blossom={decorationColors} />
        {lit > 0 ? <Ellipse cx={296} cy={168} rx={94} ry={62} fill={`url(#glow-${id})`} opacity={(phase === 'day' ? 0.35 : 0.9) * (0.35 + (0.65 * lit) / WINDOWS.length)} /> : null}
        <G>
          <Rect x={318} y={112} width={11} height={26} fill={roof} />
          <Path d="M242 146h108v54H242v-54Z" fill={wall} />
          <Path d="M232 148 296 108l64 40-6 5-58-36-58 36-6-5Z" fill={roof} />
          <Path d="M242 150l54-34 54 34v2H242v-2Z" fill={wall} />
          <Path d="M291 200v-20a6 6 0 0 1 12 0v20h-12Z" fill={mix(theme.light.accent, top, shade * 0.5)} />
          {decoration === 'snow' ? <Path d="M230 149 296 107l66 42c-6 3-10-1-14 1s-8-4-13-3-7-6-12-5-8-8-14-8-7-9-13-9-8 8-13 9-8 8-14 8-8 5-13 5-8 5-12 3-8 2-12-1Z" fill="#F7FAFD" /> : null}
          {WINDOWS.map(([x, y, w, h], i) => <Rect key={i} x={x} y={y} width={w} height={h} rx={1.500} fill={i < lit ? lampOn : lampOff} />)}
        </G>
        <Path d="M0 226c58-26 120-30 190-22 74 8 140-14 210-4v60H0v-34Z" fill={front} />
        <Path d="M297 200c-4 14-34 18-60 26-22 7-40 16-46 34h40c4-14 22-20 40-26 24-8 42-16 38-34h-12Z" fill={mix(front, '#F3E3C4', phase === 'night' ? 0.18 : 0.4)} />
        {decoration === 'lanterns' ? [[150, 0, 46], [184, 0, 30], [366, 0, 88]].map(([x, y, l], i) => <G key={i}><Path d={`M${x} ${y}v${l}`} stroke="#F2C15B" strokeWidth={1} /><Path d={`M${x! - 5} ${l}h10l4 8-4 13h-10l-4-13 4-8Z`} fill={decorationColors[i % 2]} /><Circle cx={x} cy={l! + 10} r={16} fill={`url(#glow-${id})`} /></G>) : null}
      </Svg>
      {!still && !t.reduced && decoration !== 'none' && decoration !== 'lanterns' ? Array.from({ length: decoration === 'gulls' ? 3 : 9 }, (_, i) => <Drift key={i} i={i} kind={decoration} color={decorationColors[i % decorationColors.length]!} width={width} height={height} />) : null}
      {children}
    </View>
  );
}

function Tree({ x, y, s, color, kind, blossom }: { x: number; y: number; s: number; color: string; kind: Decoration; blossom: string[] }) {
  const crown = kind === 'petals' || kind === 'leaves' ? blossom : [color, color, color];
  if (kind === 'gulls') return <G transform={`translate(${x} ${y}) scale(${s})`}><Path d="M0 8C-2-10 2-26 8-38" stroke="#6E5238" strokeWidth={3.500} fill="none" /><Path d="M8-38c-12-4-20 0-24 8M8-38C0-50-10-50-18-46M8-38c4-12 14-14 22-10M8-38c12-2 18 4 20 12" stroke={color} strokeWidth={5} fill="none" strokeLinecap="round" /></G>;
  if (kind === 'snow' || kind === 'none') return <G transform={`translate(${x} ${y}) scale(${s})`}><Path d="M-2 8h4V-4h-4V8ZM0-58l13 24H6l12 20H8l12 18h-40l12-18h-10l12-20h-7L0-58Z" fill={color} />{kind === 'snow' ? <Path d="M0-58l8 15c-5 3-11 3-16 0l8-15Z" fill="#F7FAFD" /> : null}</G>;
  return <G transform={`translate(${x} ${y}) scale(${s})`}><Path d="M0 8C0-6-1-14 0-26M0-14l8-9M0-10l-8-8" stroke="#5A4234" strokeWidth={3.500} fill="none" strokeLinecap="round" /><Circle cx={-10} cy={-28} r={12} fill={crown[0]} /><Circle cx={10} cy={-30} r={13} fill={crown[1 % crown.length]} /><Circle cx={0} cy={-41} r={13} fill={crown[2 % crown.length]} /></G>;
}

function Drift({ i, kind, color, width, height }: { i: number; kind: Decoration; color: string; width: number; height: number }) {
  const p = useSharedValue(0);
  const seconds = kind === 'gulls' ? 26 + i * 7 : 11 + (i % 4) * 3;
  useEffect(() => { p.value = 0; p.value = withDelay(i * 900, withRepeat(withTiming(1, { duration: seconds * 1000, easing: Easing.linear }), -1)); }, [p, i, seconds]);
  const x = ((i * 137) % 100) / 100;
  const style = useAnimatedStyle(() => kind === 'gulls'
    ? { transform: [{ translateX: -30 + p.value * (width + 60) }, { translateY: height * (0.24 + 0.09 * i) + Math.sin(p.value * 18) * 6 }], opacity: 0.85 }
    : { transform: [{ translateX: x * width + Math.sin(p.value * 9 + i) * 16 }, { translateY: -12 + p.value * height }, { rotate: `${p.value * (kind === 'snow' ? 0 : 420)}deg` }], opacity: p.value < 0.08 ? p.value * 11 : 0.88 });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0 }, style]}>
      {kind === 'gulls' ? <Svg width={20} height={9}><Path d="M1 7c3-5 6-6 9-1 3-5 6-4 9 1" stroke={color} strokeWidth={1.800} fill="none" strokeLinecap="round" /></Svg>
        : kind === 'snow' ? <Svg width={6} height={6}><Circle cx={3} cy={3} r={i % 2 ? 2 : 2.800} fill={color} /></Svg>
        : kind === 'petals' ? <Svg width={11} height={9}><Path d="M1 5c1-5 7-5 9 0-3 4-8 4-9 0Z" fill={color} /></Svg>
        : <Svg width={12} height={12}><Path d="M6 1c4 2 5 6 0 10C1 7 2 3 6 1Z" fill={color} /></Svg>}
    </Animated.View>
  );
}
