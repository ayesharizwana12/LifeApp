import { useLocalSearchParams, useRouter } from 'expo-router';
import { factsFor, updateGoal } from '@/data/actions';
import { useRecords } from '@/data/records';
import { today } from '@/domain/dates';
import { revisionOn } from '@/domain/tracking';
import { GoalForm } from '@/features/GoalForm';
import { Empty, Screen, useToast } from '@/ui';

export default function EditGoal() {
  const router = useRouter();
  const toast = useToast();
  const { id } = useLocalSearchParams<{ id: string }>();
  const goal = useRecords(s => s.rows.goals[id]);
  if (!goal || goal.deleted_at) return <Screen back><Empty title="This goal is gone" body="It may have been deleted on another device." /></Screen>;
  const r = revisionOn(factsFor(goal).revisions, today());
  return (
    <Screen back title="Edit goal">
      <GoalForm editing={goal} submit="Save changes" initial={{ title: goal.title, why: goal.why, category_id: goal.category_id, parent_id: goal.parent_id, routine_id: goal.routine_id, kind: goal.kind, horizon: goal.horizon, tracking: goal.tracking, time_of_day: goal.time_of_day, is_priority: goal.is_priority, recurrence: r?.recurrence ?? { type: 'none' }, target: r?.target ?? 1, start_value: r?.start_value ?? 0, unit: r?.unit ?? null }}
        onSubmit={g => { toast('Changes saved', updateGoal(goal, g)); router.back(); }} />
    </Screen>
  );
}
