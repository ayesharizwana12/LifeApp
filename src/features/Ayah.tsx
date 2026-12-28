import { Text } from 'react-native';
import { fonts, useTheme } from '@/theme';

const digits = '٠١٢٣٤٥٦٧٨٩';
/** The Quran font draws these digits inside its end-of-ayah sign. */
export const arabicNumber = (n: number) => String(n).replace(/\d/g, d => digits[+d]!);
/** Quranic text exactly as stored. Nothing trims, cuts or restyles it, and it always runs right to left. */
export function Arabic({ children, size, center, number }: { children: string; size: number; center?: boolean; number?: number }) {
  const { c } = useTheme();
  // One mark, the dot for imala in 11:41, exists only in the older release of the same font.
  const fontFamily = children.includes('\u065C') ? fonts.arabicImala : fonts.arabic;
  return <Text accessibilityLanguage="ar" {...({ lang: 'ar' } as object)} selectable style={{ fontFamily, fontSize: size, lineHeight: size * 2, color: c.ink, writingDirection: 'rtl', textAlign: center ? 'center' : 'right' }}>{children}{number ? <Text style={{ color: c.accent }}>{`\u00A0${arabicNumber(number)}`}</Text> : null}</Text>;
}
