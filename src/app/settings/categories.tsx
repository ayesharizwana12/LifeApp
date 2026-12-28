import { useState } from 'react';
import { View } from 'react-native';
import { reorderCategories, saveCategory } from '@/data/actions';
import { useTable } from '@/data/records';
import type { Category } from '@/domain/types';
import { space, swatch, swatches, useTheme } from '@/theme';
import { Button, Field, Icon, IconButton, Panel, Press, Screen, Section, T, Toggle, useToast, Wrap } from '@/ui';

const icons = ['dumbbell', 'crescent', 'drop', 'coin', 'briefcase', 'book', 'spark', 'people', 'brush', 'leaf', 'compass', 'home', 'pen', 'heart', 'sun', 'target', 'clock', 'calendar'];
type Draft = Pick<Category, 'name' | 'icon' | 'color' | 'is_sensitive'> & { id?: string };
export default function Categories() {
  const { c, dark } = useTheme();
  const toast = useToast();
  const all = [...useTable('categories')].sort((a, b) => a.sort - b.sort);
  const active = all.filter(x => !x.archived_at), archived = all.filter(x => x.archived_at);
  const [draft, setDraft] = useState<Draft | null>(null);
  const move = (i: number, by: number) => { const o = [...active]; [o[i], o[i + by]] = [o[i + by]!, o[i]!]; reorderCategories([...o, ...archived]); };
  const taken = draft && active.some(x => x.id !== draft.id && x.name.trim().toLowerCase() === draft.name.trim().toLowerCase());
  const editor = draft ? (
    <View style={{ gap: space.l, paddingVertical: space.l }}>
      <Field label="Name" value={draft.name} onChangeText={name => setDraft({ ...draft, name })} maxLength={40} error={taken ? 'You already have an area with this name' : undefined} />
      <View style={{ gap: space.s }} role="radiogroup" aria-label="Icon"><T v="label">Icon</T><Wrap gap={4}>{icons.map(i => <Press key={i} role="radio" checked={draft.icon === i} label={i} onPress={() => setDraft({ ...draft, icon: i })} style={{ width: 46, alignItems: 'center', borderRadius: 14, borderWidth: 2, borderColor: draft.icon === i ? c.accent : 'transparent' }}><Icon name={i} color={swatch(draft.color, dark)} /></Press>)}</Wrap></View>
      <View style={{ gap: space.s }} role="radiogroup" aria-label="Colour"><T v="label">Colour</T><Wrap gap={4}>{Object.keys(swatches).map(k => <Press key={k} role="radio" checked={draft.color === k} label={k} onPress={() => setDraft({ ...draft, color: k })} style={{ width: 46, alignItems: 'center', borderRadius: 23, borderWidth: 2, borderColor: draft.color === k ? c.ink : 'transparent' }}><View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: swatch(k, dark) }} /></Press>)}</Wrap></View>
      <Toggle label="Sensitive" help="Goals here start at the most discreet level if you ever share them." value={draft.is_sensitive} onChange={is_sensitive => setDraft({ ...draft, is_sensitive })} />
      <View style={{ flexDirection: 'row', gap: space.m }}><Button title="Cancel" kind="quiet" style={{ flex: 1 }} onPress={() => setDraft(null)} /><Button title="Save" style={{ flex: 1 }} disabled={!draft.name.trim() || !!taken} onPress={() => { const old = all.find(x => x.id === draft.id); saveCategory({ ...old, ...draft, name: draft.name.trim(), sort: old?.sort ?? all.length }); toast(old ? 'Area saved' : 'Area added'); setDraft(null); }} /></View>
      {draft.id ? <Button title="Archive area" kind="plain" onPress={() => { const old = all.find(x => x.id === draft.id)!; saveCategory({ ...old, archived_at: new Date().toISOString() }); toast(`${old.name} is archived. Its goals are kept.`); setDraft(null); }} /> : null}
    </View>) : null;
  return (
    <Screen back title="Areas of life">
      <Panel>{active.map((x, i) => <View key={x.id} style={{ borderBottomWidth: i === active.length - 1 ? 0 : 1, borderColor: c.line }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 58 }}>
          <Press label={`Edit ${x.name}`} expanded={draft?.id === x.id} onPress={() => setDraft(draft?.id === x.id ? null : { id: x.id, name: x.name, icon: x.icon, color: x.color, is_sensitive: x.is_sensitive })} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: space.m }}><Icon name={x.icon} color={swatch(x.color, dark)} /><T style={{ flex: 1 }}>{x.name}</T>{x.is_sensitive ? <Icon name="lock" size={16} color={c.soft} /> : null}</Press>
          {i ? <IconButton icon="up" label={`Move ${x.name} up`} onPress={() => move(i, -1)} color={c.soft} /> : <View style={{ width: 44 }} />}{i < active.length - 1 ? <IconButton icon="down" label={`Move ${x.name} down`} onPress={() => move(i, 1)} color={c.soft} /> : <View style={{ width: 44 }} />}
        </View>{draft?.id === x.id ? editor : null}</View>)}</Panel>
      {draft && !draft.id ? <Panel>{editor}</Panel> : <Button title="Add an area" icon="plus" kind="quiet" onPress={() => setDraft({ name: '', icon: 'leaf', color: 'moss', is_sensitive: false })} />}
      {archived.length ? <Section title="Archived"><Panel>{archived.map((x, i) => <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56, borderBottomWidth: i === archived.length - 1 ? 0 : 1, borderColor: c.line }}><T style={{ flex: 1 }}>{x.name}</T><Press label={`Bring back ${x.name}`} onPress={() => { saveCategory({ ...x, archived_at: null }); toast(`${x.name} is back`); }}><T v="label" color={c.accent}>Bring back</T></Press></View>)}</Panel></Section> : null}
    </Screen>
  );
}
