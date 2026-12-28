import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { factsFor } from '@/data/actions';
import { useRecords } from '@/data/records';
import { errorText, newId, useCircles, useMyShares, useSocial } from '@/data/social';
import { shareOf, type ShareLevel } from '@/domain/sharing';
import { SharedLine } from '@/features/SharedLine';
import { useCategories, useToday } from '@/features/useDay';
import { space, useTheme } from '@/theme';
import { Button, Choices, Empty, Failure, Field, Icon, Panel, Screen, Section, Skeleton, T, useToast } from '@/ui';

export default function ShareGoal() {
  const { c } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const day = useToday();
  const { id } = useLocalSearchParams<{ id: string }>();
  const goal = useRecords(s => s.rows.goals[id]);
  const sensitive = useCategories().find(x => x.id === goal?.category_id)?.is_sensitive ?? false;
  const circles = useCircles(), mine = useMyShares(id);
  const share = useSocial('share'), stop = useSocial('unshare'), post = useSocial('post');
  const [circle, setCircle] = useState('');
  const [level, setLevel] = useState<ShareLevel>(sensitive ? 'milestone' : 'percent');
  const [title, setTitle] = useState(goal?.title ?? '');
  const [message, setMessage] = useState('');
  const [postId] = useState(newId);
  if (!goal || goal.deleted_at) return <Screen back><Empty title="This goal is gone" body="It may have been deleted on another device." /></Screen>;
  if (circles.isPending) return <Screen back title="Share"><Skeleton /></Screen>;
  if (circles.error) return <Screen back title="Share"><Failure message={errorText(circles.error)} onRetry={() => void circles.refetch()} /></Screen>;
  const open = circles.data.filter(x => !x.archived_at);
  if (!open.length) return <Screen back title="Share"><Empty title="Create a circle first" body="Circles are private groups for the people you trust." action="Create a circle" onAction={() => router.push('/circle/new')} /></Screen>;
  const target = open.find(x => x.id === circle) ?? open[0]!;
  const preview = shareOf(factsFor(goal), level, title.trim() || goal.title, day);
  const already = mine.data?.find(x => x.circle_id === target.id);
  const error = share.error ?? post.error ?? stop.error;
  const headline = preview.detail ?? (preview.percent != null ? `${preview.percent}% complete` : preview.milestone ?? 'Getting started');
  return (
    <Screen back title="Share progress">
      {sensitive ? <View style={{ flexDirection: 'row', gap: space.m }}><Icon name="lock" color={c.soft} /><T color={c.soft} style={{ flex: 1 }}>This goal is in a private area of your life. It starts at the most discreet level.</T></View> : null}
      <Choices label="Circle" value={target.id} onChange={setCircle} options={open.map(x => ({ value: x.id, label: x.name }))} />
      <Choices label="How much to show" value={level} onChange={setLevel} options={[{ value: 'milestone', label: 'Milestones only' }, { value: 'percent', label: 'Percentage only' }, { value: 'full', label: 'Full progress' }]} />
      <Field label="Name to show" value={title} onChangeText={setTitle} maxLength={120} help="Use a different name if the real one says too much." />
      <Section title={`What ${target.name} will see`}><Panel><SharedLine s={preview} last /></Panel><T v="small" color={c.soft}>Your entries, notes, linked goals and everything else stay private.</T></Section>
      <Field label="Message for the feed (optional)" value={message} onChangeText={setMessage} maxLength={2000} multiline placeholder="What are you proud of?" />
      {error ? <Failure message={errorText(error)} /> : null}
      <Button title="Post to the feed" busy={post.isPending} onPress={() => post.mutate({ id: postId, circle_id: target.id, kind: 'achievement', body: message.trim(), achievement: { title: preview.title, headline } }, { onSuccess: () => { toast(`Posted to ${target.name}`); router.replace({ pathname: '/circle/[id]', params: { id: target.id } }); } })} />
      <Button title={already ? 'Update shared progress' : 'Keep sharing progress'} kind="quiet" busy={share.isPending} onPress={() => share.mutate({ ...preview, goal_id: id, circle_id: target.id }, { onSuccess: () => toast(`${target.name} can now follow this goal`) })} />
      {already ? <Button title="Stop sharing" kind="danger" busy={stop.isPending} onPress={() => stop.mutate({ goal_id: id, circle_id: target.id }, { onSuccess: () => toast(`${target.name} can no longer see this goal`) })} /> : null}
      <T v="small" color={c.soft}>A post shows this moment. Sharing progress keeps one line in the circle up to date until you stop.</T>
    </Screen>
  );
}
