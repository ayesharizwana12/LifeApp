import { useLocalSearchParams, useRouter } from 'expo-router';
import { createGoal } from '@/data/actions';
import { GoalForm, blankGoal } from '@/features/GoalForm';
import { Screen, useToast } from '@/ui';

export default function NewGoal() {
  const router = useRouter();
  const toast = useToast();
  const { parent, category } = useLocalSearchParams<{ parent?: string; category?: string }>();
  return (
    <Screen back title="New goal">
      <GoalForm initial={{ ...blankGoal, parent_id: parent ?? null, category_id: category ?? null }} submit="Add goal" onSubmit={g => { createGoal(g); toast(`${g.title} is added`); if (router.canGoBack()) router.back(); else router.replace('/today'); }} />
    </Screen>
  );
}
