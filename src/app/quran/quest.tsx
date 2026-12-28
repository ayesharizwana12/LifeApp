import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { advanceQuest, openQuest, startQuest } from '@/data/actions';
import { usePreferences, useTable } from '@/data/records';
import { surahInfo, surahText } from '@/content/quran';
import { questions } from '@/domain/quran';
import type { QuestStep, QuranSession } from '@/domain/types';
import { Arabic } from '@/features/Ayah';
import { useToday } from '@/features/useDay';
import { Scene } from '@/scene/Scene';
import { radius, space, useTheme } from '@/theme';
import { Bar, Button, Field, Icon, Press, Screen, T, useHaptic } from '@/ui';

const titles: Record<QuestStep, [string, string]> = {
  read: ['Read', 'Read or recite these ayat at your own pace.'],
  meaning: ['Understand', 'The same ayat with an English translation.'],
  check: ['Check', 'Two short questions made from the text you just read. A wrong answer costs nothing.'],
  recall: ['Remember', 'Try to say each ayah from memory, then uncover it.'],
  reflect: ['Reflect', 'If something stayed with you, write it down. This is optional and private.'],
};

export default function Quest() {
  const day = useToday();
  useTable('quran_sessions'); // redraw as steps are saved
  const [id, setId] = useState<string | null>(() => openQuest(day)?.id ?? null);
  const session = useTable('quran_sessions').find(s => s.id === id);
  const [again, setAgain] = useState(false);
  // The record counts as complete before the optional reflection, so the screen keeps its own idea of "still going".
  const [going, setGoing] = useState(() => !openQuest(day)?.completed_at);
  const begin = () => { setAgain(false); setGoing(true); setId(startQuest(day)); };
  if (!session) return <Start onStart={begin} />;
  if (!going) return <Done s={session} onAgain={() => { setAgain(true); setGoing(true); }} onMore={begin} />;
  return <Steps key={session.id + String(again)} s={session} again={again} onDone={() => setGoing(false)} />;
}

function Start({ onStart }: { onStart: () => void }) {
  const { c } = useTheme();
  const { quran } = usePreferences();
  return (
    <Screen back title="Today's Quran quest" footer={<Button title="Begin" onPress={onStart} />}>
      <T>About {quran.minutes} minutes. You can stop at any point, and the app keeps your place.</T>
      <View style={{ gap: space.m }}>{(['read', 'meaning', 'check', ...(quran.minutes >= 10 ? ['recall' as const] : []), 'reflect'] as QuestStep[]).map(s => <View key={s} style={{ flexDirection: 'row', gap: space.m }}><Icon name={s === 'read' ? 'book' : s === 'meaning' ? 'eye' : s === 'check' ? 'check' : s === 'recall' ? 'repeat' : 'pen'} color={c.accent} /><View style={{ flex: 1 }}><T v="strong">{titles[s][0]}</T><T v="small" color={c.soft}>{titles[s][1]}</T></View></View>)}</View>
    </Screen>
  );
}

function Steps({ s, again, onDone }: { s: QuranSession; again: boolean; onDone: () => void }) {
  const { c } = useTheme();
  const router = useRouter();
  const haptic = useHaptic();
  const { quran } = usePreferences();
  const info = surahInfo(s.surah);
  const text = useMemo(() => surahText(s.surah), [s.surah]);
  const ayat = Array.from({ length: s.to_ayah - s.from_ayah + 1 }, (_, i) => s.from_ayah + i);
  const asks = useMemo(() => questions(s.surah, s.from_ayah, s.to_ayah), [s.surah, s.from_ayah, s.to_ayah]);
  const [i, setI] = useState(() => (again ? 0 : Math.max(0, s.steps.findIndex(x => !s.done_steps.includes(x)))));
  const [answers, setAnswers] = useState<Record<string, string>>(again ? {} : s.answers);
  const [shown, setShown] = useState<number[]>([]);
  const [reflection, setReflection] = useState(s.reflection ?? '');
  const step = s.steps[i]!;
  const size = quran.arabicSize;
  const answered = asks.every(q => answers[q.id] !== undefined);
  const last = i === s.steps.length - 1;
  const next = () => {
    haptic(last ? 'done' : 'tap');
    advanceQuest(s, step, step === 'check' ? { answers } : step === 'reflect' ? { reflection: reflection.trim() || null } : {});
    if (last) onDone(); else setI(i + 1);
  };
  return (
    <Screen key={step} back footer={<View style={{ flexDirection: 'row', gap: space.m }}>
      {i ? <Button title="Back" kind="quiet" style={{ flex: 1 }} onPress={() => setI(i - 1)} /> : null}
      <Button title={last ? 'Finish' : step === 'read' ? 'I have read this' : 'Continue'} style={{ flex: 2 }} disabled={step === 'check' && !answered} onPress={next} /></View>}>
      <View style={{ gap: space.s }}>
        <Bar percent={((i + 1) / s.steps.length) * 100} label={`Step ${i + 1} of ${s.steps.length}`} />
        <T v="hero">{titles[step][0]}</T><T color={c.soft}>{info.name} {s.from_ayah === s.to_ayah ? s.from_ayah : `${s.from_ayah} to ${s.to_ayah}`}. {titles[step][1]}</T>
      </View>
      {step === 'read' ? <View>{s.from_ayah === 1 && text.bismillah ? <Arabic size={size} center>{text.bismillah}</Arabic> : null}{ayat.map(a => <Arabic key={a} size={size} number={a}>{text.arabic[a - 1]!}</Arabic>)}</View> : null}
      {step === 'meaning' ? <View>{ayat.map(a => <View key={a} style={{ paddingVertical: space.l, gap: space.s, borderBottomWidth: 1, borderColor: c.line }}><Arabic size={size - 2} number={a}>{text.arabic[a - 1]!}</Arabic><T>{text.translation[a - 1]}</T></View>)}<T v="small" color={c.soft} style={{ paddingTop: space.m }}>Translation: Marmaduke Pickthall, 1930. A translation is an attempt at the meaning, and explanation belongs with a teacher or a tafsir.</T></View> : null}
      {step === 'check' ? asks.map(q => {
        const given = answers[q.id], done = given !== undefined;
        return (
          <View key={q.id} style={{ gap: space.m }}>
            <T v="heading">{q.ask}</T><Arabic size={size - 2}>{q.arabic}</Arabic>
            <View style={{ gap: space.s }} role="radiogroup" aria-label={q.ask}>{q.options.map((o, n) => {
              const right = done && n === q.answer, chosen = given === String(n);
              return <Press key={n} role="radio" checked={chosen} label={done ? `${o}. ${right ? 'This is the ayah' : chosen ? 'Your choice' : ''}` : o} disabled={done} onPress={() => { haptic(n === q.answer ? 'done' : 'tap'); setAnswers({ ...answers, [q.id]: String(n) }); }} style={{ opacity: done && !right && !chosen ? 0.6 : 1, borderWidth: right || chosen ? 2 : 1, borderColor: right ? c.good : chosen ? c.soft : c.line, borderRadius: radius.control, backgroundColor: c.surface, padding: space.m }}>
                {q.optionsArabic ? <Arabic size={size - 4}>{o}</Arabic> : <T>{o}</T>}{right ? <T v="label" color={c.good}>{chosen ? 'Yes, this one' : 'It is this one'}</T> : null}
              </Press>; })}</View>
          </View>);
      }) : null}
      {step === 'recall' ? ayat.map(a => <View key={a} style={{ borderBottomWidth: 1, borderColor: c.line, paddingVertical: space.m, gap: space.s }}><T v="small" color={c.soft}>Ayah {a}</T><T>{text.translation[a - 1]}</T>{shown.includes(a) ? <Arabic size={size}>{text.arabic[a - 1]!}</Arabic> : <Button title="Uncover" kind="quiet" icon="eye" onPress={() => setShown([...shown, a])} />}</View>) : null}
      {step === 'reflect' ? <Field label="Reflection" value={reflection} onChangeText={setReflection} multiline maxLength={5000} placeholder="One thing I want to carry into today" style={{ minHeight: 160 }} /> : null}
      <Press label="Stop here and keep my place" onPress={() => router.back()}><T v="label" color={c.soft} center>Stop here and keep my place</T></Press>
    </Screen>
  );
}

function Done({ s, onAgain, onMore }: { s: QuranSession; onAgain: () => void; onMore: () => void }) {
  const { c } = useTheme();
  const router = useRouter();
  const [text, setText] = useState(s.reflection ?? '');
  return (
    <Screen header={<Scene height={250} lit={0} still />} footer={<Button title="Back to my day" onPress={() => router.dismissTo('/today')} />}>
      <View style={{ gap: space.s }}><T v="hero">You finished today&apos;s reading</T><T color={c.soft}>{surahInfo(s.surah).name} {s.from_ayah === s.to_ayah ? s.from_ayah : `${s.from_ayah} to ${s.to_ayah}`}. The next session continues from where you stopped.</T></View>
      {s.reflection === null && !s.done_steps.includes('reflect') ? <><Field label="Reflection (optional)" value={text} onChangeText={setText} multiline maxLength={5000} />{text.trim() ? <Button title="Save reflection" kind="quiet" onPress={() => advanceQuest(s, 'reflect', { reflection: text.trim() })} /> : null}</> : s.reflection ? <View style={{ borderLeftWidth: 2, borderColor: c.lamp, paddingLeft: space.m }}><T>{s.reflection}</T></View> : null}
      <View style={{ gap: space.m }}><Button title="Go through it again" kind="quiet" onPress={onAgain} /><Button title="Read the next passage" kind="quiet" onPress={onMore} /></View>
    </Screen>
  );
}
