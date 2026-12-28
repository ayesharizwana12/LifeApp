import { useState } from 'react';
import { View } from 'react-native';
import { fabrics, hairColors, optionNames, options, skins, type Avatar } from '@/domain/avatar';
import { AvatarBust } from '@/scene/Avatar';
import { radius, space, useTheme } from '@/theme';
import { Choices, Icon, Press, T, Tabs, Wrap } from '@/ui';

const names: Record<string, string> = {
  [skins[0]]: 'Porcelain', [skins[1]]: 'Light', [skins[2]]: 'Honey', [skins[3]]: 'Almond', [skins[4]]: 'Chestnut', [skins[5]]: 'Umber', [skins[6]]: 'Cocoa', [skins[7]]: 'Ebony',
  [hairColors[0]]: 'Black', [hairColors[1]]: 'Dark brown', [hairColors[2]]: 'Brown', [hairColors[3]]: 'Light brown', [hairColors[4]]: 'Golden', [hairColors[5]]: 'Auburn', [hairColors[6]]: 'Grey', [hairColors[7]]: 'Silver',
  [fabrics[0]]: 'Pine', [fabrics[1]]: 'Garnet', [fabrics[2]]: 'Emerald', [fabrics[3]]: 'Blue', [fabrics[4]]: 'Saffron', [fabrics[5]]: 'Magenta', [fabrics[6]]: 'Sage', [fabrics[7]]: 'Linen', [fabrics[8]]: 'Lilac', [fabrics[9]]: 'Charcoal',
};
function Swatches({ label, value, colors, onChange }: { label: string; value: string; colors: readonly string[]; onChange: (c: string) => void }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: space.s }} role="radiogroup" aria-label={label}>
      <T v="label">{label}</T>
      <Wrap gap={6}>{colors.map(x => (
        <Press key={x} role="radio" checked={x === value} label={names[x] ?? x} onPress={() => onChange(x)} style={{ width: 46, height: 46, alignItems: 'center', borderRadius: 23, borderWidth: 2.5, borderColor: x === value ? c.accent : 'transparent' }}>
          <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: x, borderWidth: 1, borderColor: c.line }} />
        </Press>))}</Wrap>
    </View>
  );
}
const pick = <K extends keyof typeof options>(k: K) => options[k].map(v => ({ value: v as Avatar[K], label: k === 'beard' && v === 'none' ? 'No beard' : k === 'cover' && v === 'none' ? 'Uncovered' : k === 'extra' && v === 'none' ? 'No glasses' : optionNames[v]! }));

export function AvatarStudio({ value: a, onChange }: { value: Avatar; onChange: (a: Avatar) => void }) {
  const { c } = useTheme();
  const [tab, setTab] = useState<'face' | 'head' | 'clothes'>('face');
  const set = (p: Partial<Avatar>) => onChange({ ...a, ...p });
  const covered = a.cover === 'hijab' || a.cover === 'draped';
  return (
    <View style={{ gap: space.l }}>
      <View style={{ backgroundColor: c.tint, borderRadius: radius.panel, alignItems: 'center', paddingTop: space.l, overflow: 'hidden' }}><AvatarBust a={a} size={200} label="Your avatar" /></View>
      <Tabs value={tab} onChange={setTab} options={[{ value: 'face', label: 'Face' }, { value: 'head', label: 'Hair and covering' }, { value: 'clothes', label: 'Clothes' }]} />
      {tab === 'face' ? <>
        <Swatches label="Skin" value={a.skin} colors={skins} onChange={skin => set({ skin })} />
        <Choices label="Expression" value={a.face} options={pick('face')} onChange={face => set({ face })} />
        <Choices label="Glasses" value={a.extra} options={pick('extra')} onChange={extra => set({ extra })} />
        <Choices label="Beard" value={a.beard} options={pick('beard')} onChange={beard => set({ beard })} />
      </> : tab === 'head' ? <>
        <Choices label="Head covering" value={a.cover} options={pick('cover')} onChange={cover => set({ cover })} />
        {a.cover !== 'none' ? <Swatches label="Covering colour" value={a.coverColor} colors={fabrics} onChange={coverColor => set({ coverColor })} /> : null}
        {covered ? <View style={{ flexDirection: 'row', gap: space.s }}><Icon name="eye" color={c.soft} /><T v="small" color={c.soft} style={{ flex: 1 }}>Your avatar&apos;s hair is covered, so hair choices are hidden.</T></View> : <Choices label="Hair" value={a.hair} options={pick('hair')} onChange={hair => set({ hair })} />}
        {!covered || a.beard !== 'none' ? <Swatches label="Hair colour" value={a.hairColor} colors={hairColors} onChange={hairColor => set({ hairColor })} /> : null}
      </> : <>
        <Choices label="Outfit" value={a.outfit} options={pick('outfit')} onChange={outfit => set({ outfit })} />
        <Swatches label="Outfit colour" value={a.outfitColor} colors={fabrics} onChange={outfitColor => set({ outfitColor })} />
      </>}
    </View>
  );
}
