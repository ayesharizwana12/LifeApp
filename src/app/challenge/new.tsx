import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { errorText, newId, useSocial } from '@/data/social';
import { addDays } from '@/domain/dates';
import { useToday } from '@/features/useDay';
import { useTheme } from '@/theme';
import { Button, Choices, Failure, Field, Screen, T } from '@/ui';

export default function NewChallenge() {
  const { c } = useTheme();
  const router = useRouter();
  const day = useToday();
  const { circle } = useLocalSearchParams<{ circle: string }>();
  const make = useSocial('challenge');
  const [id] = useState(newId);
  const [title, setTitle] = useState('');
  const [unit, setUnit] = useState('');
  const [target, setTarget] = useState('');
  const [about, setAbout] = useState('');
  const [days, setDays] = useState<'7' | '14' | '30'>('30');
  const n = Number(target.replace(/,/g, ''));
  const ok = title.trim() && unit.trim() && n > 0 && Number.isFinite(n);
  return (
    <Screen back title="New challenge">
      <T color={c.soft}>Everyone adds to one shared total. The circle sees the total, and each person sees only their own part. Good for pages, steps, workouts or a savings habit counted in weeks. Prayer, body weight and money amounts are better kept private.</T>
      <Field label="Name" value={title} onChangeText={setTitle} maxLength={80} placeholder="Read together this month" />
      <Field label="What are you counting?" value={unit} onChangeText={setUnit} maxLength={20} placeholder="pages" autoCapitalize="none" />
      <Field label="Target for the whole group" value={target} onChangeText={setTarget} keyboardType="decimal-pad" placeholder="600" error={target && !(n > 0) ? 'Enter a number above zero' : undefined} />
      <Choices label="How long?" value={days} onChange={setDays} options={[{ value: '7', label: 'One week' }, { value: '14', label: 'Two weeks' }, { value: '30', label: 'Thirty days' }]} />
      <Field label="Details (optional)" value={about} onChangeText={setAbout} maxLength={500} multiline />
      {make.error ? <Failure message={errorText(make.error)} /> : null}
      <Button title="Start challenge" disabled={!ok} busy={make.isPending} onPress={() => make.mutate({ id, circle_id: circle, title: title.trim(), description: about.trim(), unit: unit.trim(), group_target: n, starts_on: day, ends_on: addDays(day, Number(days) - 1) }, { onSuccess: () => router.dismissTo({ pathname: '/circle/[id]', params: { id: circle, tab: 'challenges' } }) })} />
    </Screen>
  );
}
