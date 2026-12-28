import { useState } from 'react';
import { View } from 'react-native';
import { deleteRoutine, saveRoutine, setGoal } from '@/data/actions';
import { useTable } from '@/data/records';
import type { Routine, TimeOfDay } from '@/domain/types';
import { timesOfDay } from '@/features/useDay';
import { space, useTheme } from '@/theme';
import { Button, Chip, Choices, Empty, Field, Panel, Press, Row, Screen, Section, T, useToast, Wrap } from '@/ui';

export default function Routines() {
  const { c } = useTheme();
  const toast = useToast();
  const routines = [...useTable('routines')].sort((a, b) => a.sort - b.sort);
  const habits = useTable('goals').filter(g => g.kind === 'habit' && !g.archived_at);
  const [open, setOpen] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [time, setTime] = useState<TimeOfDay>('morning');
  const add = () => { const id = saveRoutine({ name: name.trim(), time_of_day: time }); setName(''); setOpen(id); toast('Routine added'); };
  return (
    <Screen back title="Routines">
      <T color={c.soft}>A routine groups habits you do together, so you can finish them all with one tap on Today.</T>
      {routines.map((r: Routine) => {
        const mine = habits.filter(h => h.routine_id === r.id);
        return (
          <Panel key={r.id}>
            <Row title={r.name} detail={`${timesOfDay.find(t => t.id === r.time_of_day)!.name}, ${mine.length} ${mine.length === 1 ? 'habit' : 'habits'}`} last={open !== r.id} onPress={() => setOpen(open === r.id ? null : r.id)} />
            {open === r.id ? <View style={{ gap: space.l, paddingVertical: space.l }}>
              {habits.length ? <Wrap>{habits.map(h => <Chip key={h.id} role="checkbox" label={h.title} selected={h.routine_id === r.id} onPress={() => setGoal(h, { routine_id: h.routine_id === r.id ? null : r.id })} />)}</Wrap> : <T color={c.soft}>Add a habit first, then come back to place it here.</T>}
              <Press label={`Delete ${r.name}`} onPress={() => toast(`${r.name} is deleted. Its habits are kept.`, deleteRoutine(r))}><T v="label" color={c.danger}>Delete routine</T></Press>
            </View> : null}
          </Panel>);
      })}
      {!routines.length ? <Empty title="No routines yet" body="Try one for the morning with two or three habits." /> : null}
      <Section title="New routine"><View style={{ gap: space.l }}>
        <Field label="Name" value={name} onChangeText={setName} maxLength={60} placeholder="Slow morning" />
        <Choices label="Time of day" value={time} onChange={setTime} options={timesOfDay.map(t => ({ value: t.id, label: t.name }))} />
        <Button title="Add routine" disabled={!name.trim()} onPress={add} />
      </View></Section>
    </Screen>
  );
}
