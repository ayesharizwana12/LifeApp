import { useState } from 'react';
import { View } from 'react-native';
import { setPreferences, usePreferences } from '@/data/records';
import { deviceTimezone } from '@/domain/dates';
import { clock, methodNames, places, prayerTimes, worshipNames } from '@/domain/prayer';
import { EXTRA_WORSHIP, PRAYERS, type MethodId, type Preferences } from '@/domain/types';
import { useToday } from '@/features/useDay';
import { space, useTheme } from '@/theme';
import { Button, Chip, Choices, Field, IconButton, Panel, Press, Screen, Section, T, Toggle, Wrap } from '@/ui';

export default function FaithSettings() {
  const { c } = useTheme();
  const { faith, quran } = usePreferences();
  const day = useToday();
  const set = (p: Partial<Preferences['faith']>) => setPreferences({ faith: { ...faith, ...p } });
  const [find, setFind] = useState('');
  const [own, setOwn] = useState(false);
  const [change, setChange] = useState(!faith.place);
  const [methods, setMethods] = useState(false);
  const [place, setPlace] = useState({ name: '', lat: '', lng: '' });
  const lat = Number(place.lat), lng = Number(place.lng);
  const valid = !!place.name.trim() && !!place.lat && !!place.lng && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  const times = prayerTimes(faith, day);
  const found = places.filter(p => p.name.toLowerCase().includes(find.trim().toLowerCase()));
  return (
    <Screen back title="Faith and prayer times">
      <Panel><Toggle label="Track daily Salah" value={faith.enabled} onChange={enabled => set({ enabled })} /><Toggle label="Daily Quran quest" value={quran.enabled} onChange={enabled => setPreferences({ quran: { ...quran, enabled } })} /></Panel>
      <Section title="City" action={faith.place ? (change ? 'Close' : 'Change') : undefined} onAction={() => setChange(!change)}>
        <T color={c.soft}>{faith.place ? `Times are calculated for ${faith.place.name}.` : 'Choose a city to see prayer times. The app never asks for your location.'}</T>
        {change ? <><Field label="Find a city" value={find} onChangeText={setFind} autoCorrect={false} />
        {found.length ? <Wrap>{found.map(p => <Chip key={p.name} label={p.name} selected={faith.place?.name === p.name} onPress={() => { set({ place: p }); setChange(false); setFind(''); }} />)}</Wrap> : <T color={c.soft}>That city is not in the list. Add it with its coordinates below.</T>}
        {own ? <View style={{ gap: space.m }}><Field label="Place name" value={place.name} onChangeText={name => setPlace({ ...place, name })} maxLength={40} /><Field label="Latitude" value={place.lat} onChangeText={v => setPlace({ ...place, lat: v })} keyboardType="numbers-and-punctuation" placeholder="43.65" /><Field label="Longitude" value={place.lng} onChangeText={v => setPlace({ ...place, lng: v })} keyboardType="numbers-and-punctuation" placeholder="-79.38" help={`Uses this phone's time zone, ${deviceTimezone()}.`} /><Button title="Use this place" disabled={!valid} onPress={() => { set({ place: { name: place.name.trim(), lat, lng, timeZone: deviceTimezone() } }); setOwn(false); setChange(false); }} /></View> : <Press label="Add another place" onPress={() => setOwn(true)}><T v="label" color={c.accent}>Add another place</T></Press>}</> : null}
      </Section>
      <Section title="Calculation" action={methods ? 'Close' : 'Change'} onAction={() => setMethods(!methods)}>
        {methods ? <Choices value={faith.method} onChange={method => { set({ method }); setMethods(false); }} options={(Object.keys(methodNames) as MethodId[]).map(value => ({ value, label: methodNames[value] }))} /> : <T>{methodNames[faith.method]}</T>}
        <Choices label="Asr time" value={faith.asr} onChange={asr => set({ asr })} options={[{ value: 'standard', label: 'Standard' }, { value: 'hanafi', label: 'Hanafi' }]} />
      </Section>
      {times ? <Section title="Adjust by minutes"><Panel>{PRAYERS.map((p, i) => { const n = faith.adjust[p] ?? 0, move = (by: number) => set({ adjust: { ...faith.adjust, [p]: Math.max(-60, Math.min(60, n + by)) } });
        return <View key={p} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56, borderBottomWidth: i === 4 ? 0 : 1, borderColor: c.line }}><View style={{ flex: 1 }}><T>{worshipNames[p]}</T><T v="small" color={c.soft}>{clock(times[p], faith.place!.timeZone)}</T></View><IconButton icon="down" label={`${worshipNames[p]} one minute earlier`} onPress={() => move(-1)} /><T style={{ width: 40 }} center>{n > 0 ? `+${n}` : n}</T><IconButton icon="up" label={`${worshipNames[p]} one minute later`} onPress={() => move(1)} /></View>; })}</Panel><T v="small" color={c.soft}>Use this to match your local mosque.</T></Section> : null}
      <Section title="Also track"><Wrap>{EXTRA_WORSHIP.map(x => <Chip key={x} role="checkbox" label={worshipNames[x]} selected={faith.extras.includes(x)} onPress={() => set({ extras: faith.extras.includes(x) ? faith.extras.filter(y => y !== x) : [...faith.extras, x] })} />)}</Wrap></Section>
      <T v="small" color={c.soft}>This app records what you choose to record. It gives no rulings. For questions of practice, ask a scholar you trust.</T>
    </Screen>
  );
}
