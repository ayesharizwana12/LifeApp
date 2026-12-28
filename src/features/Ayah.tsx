import { Text } from 'react-native';
import { fonts, useTheme } from '@/theme';

const digits = '٠١٢٣٤٥٦٧٨٩';
export const arabicNumber = (n: number) => String(n).replace(/\d/g, d => digits[+d]!);
/** Quranic text exactly as stored. Nothing trims, cuts or restyles it, and it always runs right to left. */
export function Arabic({ children, size, center, number }: { children: string; size: number; center?: boolean; number?: number }) {
  const { c } = useTheme();
  return <Text accessibilityLanguage="ar" {...({ lang: 'ar' } as object)} selectable style={{ fontFamily: fonts.arabic, fontSize: size, lineHeight: size * 2.15, color: c.ink, writingDirection: 'rtl', textAlign: center ? 'center' : 'right' }}>{children}{number ? <Text style={{ color: c.accent }}>{` \u06DD${arabicNumber(number)}`}</Text> : null}</Text>;
}
