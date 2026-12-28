import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { finishOnboarding } from '@/data/actions';
import { usePreferences, useRecords, setPreferences } from '@/data/records';
import { readAvatar, type Avatar } from '@/domain/avatar';
import { categorySeeds, goalTemplates } from '@/domain/defaults';
import { describeRecurrence } from '@/domain/tracking';
import { AvatarStudio } from '@/features/AvatarStudio';
import { ThemePicker } from '@/features/ThemePicker';
import { Scene } from '@/scene/Scene';
import { space, swatch, useTheme } from '@/theme';
import { Bar, Button, Chip, Field, Icon, Panel, Press, Screen, T, Toggle, Wrap } from '@/ui';

const steps = ['theme', 'avatar', 'word', 'areas', 'goals', 'faith'] as const;
const copy: Record<(typeof steps)[number], [string, string]> = {
  theme: ['Choose your world', 'The scene follows the time of day. You can change this whenever you like.'],
  avatar: ['Make your avatar', 'This is how your circle will see you.'],
  word: ['Name your year', 'Both of these stay private. Leave them empty if nothing comes to mind.'],
  areas: ['Areas of your life', 'Pick the ones you want to look after now. You can rename them or add your own later.'],
  goals: ['A few things to begin with', 'Start small. Two or three is plenty, and you can skip this.'],
  faith: ['Faith', 'These are private to you and never scored, ranked or rewarded.'],
};

export default function Onboarding() {
  const { c, dark } = useTheme();
  const router = useRouter();
  const p = usePreferences();
  const guest = useRecords(s => s.mode === 'guest');
  const [i, setI] = useState(0);
  const [name, setName] = useState(p.name);
  const [avatar, setAvatar] = useState<Avatar>(() => readAvatar(p.avatar));
  const [word, setWord] = useState(p.wordOfYear);
  const [promise, setPromise] = useState(p.promise);
  const [areas, setAreas] = useState(categorySeeds.filter(s => s.suggested).map(s => s.template));
  const [goals, setGoals] = useState<string[]>([]);
  const [salah, setSalah] = useState(true);
  const [quran, setQuran] = useState(true);
  const step = steps[i]!;
  const flip = (list: string[], x: string) => (list.includes(x) ? list.filter(y => y !== x) : [...list, x]);
  const finish = () => {
    finishOnboarding({ templates: areas, goals: goalTemplates.filter(g => goals.includes(g.id)), preferences: { name: name.trim() || p.name || 'Me', avatar, wordOfYear: word.trim(), promise: promise.trim(), faith: { ...p.faith, enabled: salah }, quran: { ...p.quran, enabled: quran } } });
    router.replace('/today');
  };
  const next = () => (i === steps.length - 1 ? finish() : setI(i + 1));
  const offered = goalTemplates.filter(g => areas.includes(g.category));
  return (
    <Screen key={step} header={step === 'theme' ? <Scene height={230} lit={4} /> : <View style={{ height: 56 }} />}
      footer={<View style={{ gap: space.s }}><Bar percent={((i + 1) / steps.length) * 100} label={`Step ${i + 1} of ${steps.length}`} />
        <View style={{ flexDirection: 'row', gap: space.m, marginTop: space.s }}>{i > 0 ? <Button title="Back" kind="quiet" onPress={() => setI(i - 1)} style={{ flex: 1 }} /> : null}<Button title={i === steps.length - 1 ? 'Open my day' : 'Continue'} onPress={next} style={{ flex: 2 }} /></View>
        {i < steps.length - 1 ? <Press onPress={finish} label="Skip the rest"><T v="label" color={c.soft} center>Skip the rest</T></Press> : null}</View>}>
      <View style={{ gap: space.s }}><T v="hero">{copy[step][0]}</T><T color={c.soft}>{copy[step][1]}</T></View>
      {step === 'theme' ? <ThemePicker value={p.theme} onChange={theme => setPreferences({ theme })} /> : null}
      {step === 'avatar' ? <>{guest ? <Field label="Name" value={name} onChangeText={setName} maxLength={40} /> : null}<AvatarStudio value={avatar} onChange={setAvatar} /></> : null}
      {step === 'word' ? <>
        <Field label="Word of the year" value={word} onChangeText={setWord} maxLength={24} placeholder="Steady" />
        <Field label="A promise to yourself" value={promise} onChangeText={setPromise} maxLength={200} multiline placeholder="I will keep going gently, even on small days." />
      </> : null}
      {step === 'areas' ? <Wrap>{categorySeeds.map(s => <Chip key={s.template} role="checkbox" label={s.name} icon={s.icon} color={swatch(s.color, dark)} selected={areas.includes(s.template)} onPress={() => setAreas(flip(areas, s.template))} />)}</Wrap> : null}
      {step === 'goals' ? offered.length ? <Panel>{offered.map((g, n) => {
        const on = goals.includes(g.id), seed = categorySeeds.find(s => s.template === g.category)!;
        return (
          <Press key={g.id} role="checkbox" checked={on} label={g.title} onPress={() => setGoals(flip(goals, g.id))} style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: 60, borderBottomWidth: n === offered.length - 1 ? 0 : 1, borderColor: c.line }}>
            <Icon name={seed.icon} color={swatch(seed.color, dark)} />
            <View style={{ flex: 1 }}><T>{g.title}</T><T v="small" color={c.soft}>{[g.kind === 'outcome' ? 'A result to reach' : describeRecurrence(g.recurrence), g.tracking === 'check' ? '' : `${g.target.toLocaleString()} ${g.unit}`].filter(Boolean).join(', ')}</T></View>
            <View style={{ width: 26, height: 26, borderRadius: 8, borderWidth: 1.5, borderColor: on ? c.accent : c.soft, backgroundColor: on ? c.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{on ? <Icon name="check" size={16} color={c.onAccent} /> : null}</View>
          </Press>);
      })}</Panel> : <T color={c.soft}>Choose an area on the previous step to see ideas, or continue and add your own goals later.</T> : null}
      {step === 'faith' ? <Panel>
        <Toggle label="Track daily Salah" help="Shows the five prayers on Today." value={salah} onChange={setSalah} />
        <Toggle label="Daily Quran quest" help="A short reading session, from five minutes." value={quran} onChange={setQuran} />
      </Panel> : null}
    </Screen>
  );
}
