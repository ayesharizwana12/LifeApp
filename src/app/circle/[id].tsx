import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useRecords } from '@/data/records';
import { errorText, newId, PAGE, useChallenges, useCircle, useLiveCircle, useMembers, usePosts, useShares, useSocial, type Challenge } from '@/data/social';
import { readAvatar } from '@/domain/avatar';
import { format } from '@/domain/dates';
import { LogAmount } from '@/features/ActionRow';
import { PostCard } from '@/features/PostCard';
import { SharedLine } from '@/features/SharedLine';
import { useToday } from '@/features/useDay';
import { AvatarBadge } from '@/scene/Avatar';
import { space, useTheme } from '@/theme';
import { Bar, Button, Confirm, Empty, Failure, Field, IconButton, Panel, Press, Screen, Skeleton, T, Tabs, useToast } from '@/ui';

type Tab = 'feed' | 'progress' | 'challenges';
export default function CircleScreen() {
  const { c } = useTheme();
  const router = useRouter();
  const p = useLocalSearchParams<{ id: string; tab?: Tab }>();
  const circle = useCircle(p.id);
  const members = useMembers(p.id);
  const [tab, setTab] = useState<Tab>(p.tab ?? 'feed');
  useLiveCircle(p.id);
  if (circle.isPending) return <Screen back><Skeleton lines={5} /></Screen>;
  if (circle.error) return <Screen back><Failure message={errorText(circle.error)} onRetry={() => void circle.refetch()} /></Screen>;
  const x = circle.data;
  if (!x) return <Screen back><Empty title="You are not in this circle" body="It may have been deleted, or you may have left it." action="Back to circles" onAction={() => router.dismissTo('/circles')} /></Screen>;
  const active = (members.data ?? []).filter(m => m.status === 'active');
  const admin = x.role !== 'member';
  const waiting = admin ? (members.data ?? []).filter(m => m.status === 'pending').length : 0;
  return (
    <Screen back title={x.name} right={<IconButton icon="gear" label="Circle settings" onPress={() => router.push({ pathname: '/circle/manage', params: { id: p.id } })} />}>
      <View style={{ gap: space.m, marginTop: -space.m }}>
        {x.description ? <T color={c.soft}>{x.description}</T> : null}
        <Press label={`Members: ${active.map(m => m.person.display_name).join(', ')}`} onPress={() => router.push({ pathname: '/circle/manage', params: { id: p.id } })}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>{active.slice(0, 7).map((m, i) => <View key={m.user_id} style={{ marginLeft: i ? -8 : 0 }}><AvatarBadge a={readAvatar(m.person.avatar)} size={40} /></View>)}<T v="small" color={c.soft} style={{ marginLeft: space.m }}>{active.length === 1 ? 'Only you so far' : `${active.length} people`}</T></View>
        </Press>
        {waiting ? <Button title={`${waiting} waiting to join`} kind="quiet" onPress={() => router.push({ pathname: '/circle/manage', params: { id: p.id } })} /> : null}
        {active.length === 1 && admin && !x.archived_at ? <Button title="Invite someone" icon="plus" kind="quiet" onPress={() => router.push({ pathname: '/circle/manage', params: { id: p.id } })} /> : null}
        {x.archived_at ? <T color={c.soft}>This circle is archived. You can still read it.</T> : null}
      </View>
      <Tabs value={tab} onChange={setTab} options={[{ value: 'feed', label: 'Feed' }, { value: 'progress', label: 'Shared goals' }, { value: 'challenges', label: 'Challenges' }]} />
      {tab === 'feed' ? <Feed id={p.id} admin={admin} readOnly={!!x.archived_at} /> : tab === 'progress' ? <Progress id={p.id} /> : <Challenges id={p.id} admin={admin} readOnly={!!x.archived_at} />}
    </Screen>
  );
}

function Feed({ id, admin, readOnly }: { id: string; admin: boolean; readOnly: boolean }) {
  const toast = useToast();
  const [pages, setPages] = useState(1);
  const posts = usePosts(id, pages);
  const post = useSocial('post');
  const [text, setText] = useState('');
  const [key, setKey] = useState(newId);
  const send = () => post.mutate({ id: key, circle_id: id, kind: 'text', body: text.trim() }, { onSuccess: () => { setText(''); setKey(newId()); toast('Posted'); } });
  return (
    <View style={{ gap: space.m }}>
      {!readOnly ? <><Field label="Share something" value={text} onChangeText={setText} multiline maxLength={2000} placeholder="A small win, a thought, an encouragement" style={{ minHeight: 76 }} />
        {post.error ? <Failure message={errorText(post.error)} /> : null}
        {text.trim() ? <Button title="Post" busy={post.isPending} onPress={send} /> : null}</> : null}
      {posts.isPending ? <Skeleton lines={5} /> : posts.error ? <Failure message={errorText(posts.error)} onRetry={() => void posts.refetch()} /> : !posts.data.length ? <Empty title="No posts yet" body="Write the first one here, or open a goal and share your progress from there." /> : <View>{posts.data.map(x => <PostCard key={x.id} post={x} admin={admin} readOnly={readOnly} />)}</View>}
      {posts.data && posts.data.length >= pages * PAGE ? <Button title="Show older posts" kind="quiet" busy={posts.isFetching} onPress={() => setPages(pages + 1)} /> : null}
    </View>
  );
}

function Progress({ id }: { id: string }) {
  const { c } = useTheme();
  const router = useRouter();
  const me = useRecords(s => s.userId);
  const shares = useShares(id);
  if (shares.isPending) return <Skeleton />;
  if (shares.error) return <Failure message={errorText(shares.error)} onRetry={() => void shares.refetch()} />;
  if (!shares.data.length) return <Empty title="Nobody shares a goal here yet" body="Open one of your goals and choose the share button. You decide how much this circle sees." action="Open my goals" onAction={() => router.dismissTo('/goals')} />;
  return <View style={{ gap: space.m }}><Panel>{shares.data.map((s, i, l) => <SharedLine key={s.goal_id} s={s} who={s.user_id === me ? 'You' : s.person?.display_name} last={i === l.length - 1} />)}</Panel><T v="small" color={c.soft}>Listed by most recent change. People are not ranked.</T></View>;
}

function Challenges({ id, admin, readOnly }: { id: string; admin: boolean; readOnly: boolean }) {
  const router = useRouter();
  const day = useToday();
  const list = useChallenges(id);
  const add = () => router.push({ pathname: '/challenge/new', params: { circle: id } });
  if (list.isPending) return <Skeleton />;
  if (list.error) return <Failure message={errorText(list.error)} onRetry={() => void list.refetch()} />;
  return (
    <View style={{ gap: space.xl }}>
      {!list.data.length ? <Empty title="No challenges yet" body="Set one target for the whole group and add to it together." action={readOnly ? undefined : 'Start a challenge'} onAction={add} /> : null}
      {list.data.map(x => <ChallengeItem key={x.id} x={x} day={day} admin={admin} readOnly={readOnly} />)}
      {list.data.length && !readOnly ? <Button title="Start a challenge" kind="quiet" onPress={add} /> : null}
    </View>
  );
}
function ChallengeItem({ x, day, admin, readOnly }: { x: Challenge; day: string; admin: boolean; readOnly: boolean }) {
  const { c } = useTheme();
  const toast = useToast();
  const me = useRecords(s => s.userId);
  const join = useSocial('joinChallenge'), leave = useSocial('leaveChallenge'), add = useSocial('contribute'), del = useSocial('deleteChallenge');
  const [menu, setMenu] = useState(false);
  const canDelete = admin || x.created_by === me;
  const state = day < x.starts_on ? 'soon' : day > x.ends_on ? 'over' : 'on';
  const fail = { onError: (e: unknown) => toast(errorText(e)) };
  const short = (d: string) => format(d, { month: 'short', day: 'numeric' });
  const contribute = (value: number) => add.mutate({ id: x.id, day, value }, { ...fail, onSuccess: () => toast(`Added ${value.toLocaleString()} ${x.unit}`, () => add.mutate({ id: x.id, day, value: -value }, fail)) });
  return (
    <Panel style={{ paddingVertical: space.l, gap: space.m }}>
      <View style={{ flexDirection: 'row' }}><View style={{ flex: 1 }}><T v="heading">{x.title}</T><T v="small" color={c.soft}>{state === 'soon' ? `Starts ${short(x.starts_on)}` : state === 'over' ? `Ended ${short(x.ends_on)}` : `Until ${short(x.ends_on)}`}, {x.participants === 1 ? '1 person taking part' : `${x.participants} people taking part`}</T></View>{canDelete || x.joined ? <IconButton icon={menu ? 'close' : 'more'} label={`Options for ${x.title}`} onPress={() => setMenu(!menu)} color={c.soft} /> : null}</View>
      {x.description ? <T>{x.description}</T> : null}
      <Bar percent={(x.group_total / x.group_target) * 100} label={x.title} />
      <T>{`Together ${x.group_total.toLocaleString()} of ${x.group_target.toLocaleString()} ${x.unit}${x.joined ? `. You added ${x.my_total.toLocaleString()}.` : '.'}`}</T>
      {readOnly || state === 'over' ? null : x.joined ? <>
        {state === 'on' ? <LogAmount unit={x.unit} suggestions={[]} onLog={contribute} /> : null}
      </> : <Button title="Take part" busy={join.isPending} onPress={() => join.mutate(x.id, { ...fail, onSuccess: () => toast('You are taking part') })} />}
      {menu && x.joined && !readOnly && state !== 'over' ? <Button title="Leave challenge" kind="quiet" busy={leave.isPending} onPress={() => leave.mutate(x.id, { ...fail, onSuccess: () => { setMenu(false); toast('You left the challenge'); } })} /> : null}
      {menu && canDelete ? <Confirm title="Delete challenge" body="The challenge and everyone's contributions to it are removed." action="Delete" busy={del.isPending} onConfirm={() => del.mutate(x.id, fail)} /> : null}
    </Panel>
  );
}
