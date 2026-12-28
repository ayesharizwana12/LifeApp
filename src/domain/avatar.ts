import { z } from 'zod';

export const skins = ['#F6D7C3', '#EBC0A0', '#DBA37C', '#C1855C', '#A16A45', '#7F4F32', '#5F3824', '#432719'] as const;
export const hairColors = ['#1C1512', '#3A2418', '#5E3A22', '#8C5A2F', '#C08B4C', '#8D2F23', '#8A8580', '#D9D4CC'] as const;
export const fabrics = ['#13302F', '#8A2B45', '#0E614C', '#38518B', '#D9952B', '#A02F63', '#6F7F6A', '#E7DFD3', '#C9B7D6', '#2A2A33'] as const;
export const options = {
  hair: ['short', 'crop', 'waves', 'long', 'bob', 'curls', 'bun'],
  cover: ['none', 'hijab', 'draped', 'cap', 'beanie'],
  outfit: ['knit', 'abaya', 'kameez', 'hoodie', 'collar'],
  face: ['calm', 'smile', 'bright'],
  extra: ['none', 'glasses', 'round_glasses'],
  beard: ['none', 'short', 'full'],
} as const;
export const optionNames: Record<string, string> = {
  short: 'Short', crop: 'Close crop', waves: 'Waves', long: 'Long', bob: 'Bob', curls: 'Curls', bun: 'Bun', none: 'None', hijab: 'Hijab', draped: 'Draped scarf', cap: 'Kufi', beanie: 'Beanie',
  knit: 'Knit jumper', abaya: 'Abaya', kameez: 'Kameez', hoodie: 'Hoodie', collar: 'Shirt', calm: 'Calm', smile: 'Smile', bright: 'Bright', glasses: 'Glasses', round_glasses: 'Round glasses', full: 'Full',
};
const color = z.string().regex(/^#[0-9A-Fa-f]{6}$/);
const schema = z.object({
  skin: color.catch(skins[3]), hair: z.enum(options.hair).catch('waves'), hairColor: color.catch(hairColors[1]),
  cover: z.enum(options.cover).catch('none'), coverColor: color.catch(fabrics[0]), outfit: z.enum(options.outfit).catch('knit'), outfitColor: color.catch(fabrics[1]),
  face: z.enum(options.face).catch('smile'), extra: z.enum(options.extra).catch('none'), beard: z.enum(options.beard).catch('none'),
});
export type Avatar = z.infer<typeof schema>;
/** Anything missing or unknown falls back to a default, so an older app can still draw a newer avatar. */
export const readAvatar = (raw: unknown): Avatar => schema.parse(raw && typeof raw === 'object' ? raw : {});
