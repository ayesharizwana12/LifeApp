import Svg, { Circle, Path } from 'react-native-svg';

/** One drawn set: 24-unit grid, 1.75 stroke, round ends, no fills. Icons always sit beside a word or carry a label. */
const paths = {
  sun: 'M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9ZM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
  target: 'M12 3a9 9 0 1 0 9 9M12 7.5a4.5 4.5 0 1 0 4.5 4.5M12 12l8-8M20 4v3.5M20 4h-3.5',
  people: 'M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 20c.4-3.6 3-6 6.500-6s6.100 2.400 6.500 6M15.500 4.800a3.500 3.500 0 0 1 0 6.400M18 14.400c2 .8 3.200 2.800 3.500 5.600',
  path: 'M6 21c0-4 3-4.500 6-5.500s6-2 6-5-3-4-6-4M12 6.500 14.500 4M12 6.500 14.500 9M4 21h4',
  person: 'M12 11.500a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.500 20.500c.5-4 3.500-6.500 7.500-6.500s7 2.500 7.500 6.500',
  plus: 'M12 5v14M5 12h14', check: 'M5 12.500 10 17.500 19.500 7', close: 'M6 6l12 12M18 6 6 18', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', down: 'M5 9l7 7 7-7', up: 'M5 15l7-7 7 7',
  undo: 'M4 9h10a5.500 5.500 0 0 1 0 11H9M4 9l4-4M4 9l4 4', more: 'M5 12h.01M12 12h.01M19 12h.01', edit: 'M4 20l1-4L16.500 4.500l3 3L8 19l-4 1ZM14 7l3 3', trash: 'M4.500 7h15M9 7V4.500h6V7M6.500 7l1 13h9l1-13M10 11v5M14 11v5',
  heart: 'M12 20S4 15 4 9.500A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 8 2.500C20 15 12 20 12 20Z', comment: 'M4 5h16v11H11l-4.500 4V16H4V5Z', share: 'M12 15V4M12 4 8 8M12 4l4 4M5 13v7h14v-7', pin: 'M9 4h6l-1 6 3 3H7l3-3-1-6ZM12 13v7', flag: 'M6 21V4h12l-2.500 4L18 12H6',
  lock: 'M6 11h12v9H6v-9ZM8.500 11V8a3.500 3.500 0 0 1 7 0v3', gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5ZM9 19.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z',
  dumbbell: 'M8 12h8M5.500 7.500v9M8 6v12M16 6v12M18.500 7.500v9M3 10.500v3M21 10.500v3', crescent: 'M19.500 14.500A8.500 8.500 0 1 1 11 4a6.800 6.800 0 0 0 8.500 10.500Z', drop: 'M12 3.500s6.500 6.700 6.500 11a6.500 6.500 0 0 1-13 0c0-4.300 6.500-11 6.500-11Z',
  coin: 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17ZM14.500 9c-.5-1-1.400-1.400-2.500-1.400-1.400 0-2.500.8-2.500 2s1 1.800 2.500 2.200c1.600.4 2.700 1 2.700 2.300s-1.200 2.200-2.700 2.200c-1.300 0-2.300-.5-2.800-1.600M12 6v12',
  briefcase: 'M3.500 8h17v11.500h-17V8ZM9 8V5h6v3M3.500 13h17', book: 'M12 6.500C10 5 7 4.500 3.500 4.500v13.500c3.500 0 6.500.5 8.500 2 2-1.500 5-2 8.500-2V4.500C17 4.500 14 5 12 6.500ZM12 6.500V20', spark: 'M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2 2-7Z',
  brush: 'M20 4c-6 2-10 6-11.500 9.500l2 2C14 14 18 10 20 4ZM8 14c-2.500 0-3.500 1.500-3.500 3.500 0 1-.5 2-1.500 2.500 4 .8 7-.5 7.500-3.500', leaf: 'M5 19C4 10 9 4.500 20 4.500 20 15 14.500 20 7 18M5 20.500c1.500-5 4.500-8 9-10', compass: 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17ZM15.500 8.500l-2 5-5 2 2-5 5-2Z',
  home: 'M4 11l8-7 8 7M6 9.500V20h12V9.500M10 20v-5.500h4V20', pen: 'M5 20l1.500-5L17 4.500 19.500 7 9 17.500 5 20ZM12 20h7', calendar: 'M4 6h16v14H4V6ZM4 10.500h16M8.500 3.500V7M15.500 3.500V7', clock: 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17ZM12 7.500V12l3 2', chart: 'M4 20h16M7 20v-6M12 20V6M17 20v-9',
  cloud: 'M7 18.500a4 4 0 0 1-.3-8A5.500 5.500 0 0 1 17.300 9.500 4.500 4.500 0 0 1 17 18.500H7Z', eye: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12ZM12 14.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z', bookmark: 'M7 4h10v16l-5-4-5 4V4Z', rest: 'M4 13h16v4H4v-4ZM6 13V9h12v4M4 17v2M20 17v2', repeat: 'M5 11V9.500A3.500 3.500 0 0 1 8.500 6H19M19 6l-3-3M19 6l-3 3M19 13v1.500a3.500 3.500 0 0 1-3.500 3.500H5M5 18l3-3M5 18l3 3',
} as const;
export type IconName = keyof typeof paths;
export const isIcon = (s: string): s is IconName => s in paths;

export function Icon({ name, size = 22, color }: { name: string; size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" accessible={false} aria-hidden>
      <Path d={paths[isIcon(name) ? name : 'leaf']} stroke={color} strokeWidth={name === 'more' ? 3 : 1.75} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
export function Dot({ color, size = 8 }: { color: string; size?: number }) {
  return <Svg width={size} height={size} viewBox="0 0 8 8" aria-hidden><Circle cx={4} cy={4} r={4} fill={color} /></Svg>;
}
