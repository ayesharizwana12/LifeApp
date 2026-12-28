import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { server } from '@/config/env';
import { useRecords } from '@/data/records';
import { errorText, useCircles } from '@/data/social';
import { space, useTheme } from '@/theme';
import { Button, Empty, Failure, Icon, Panel, Row, Screen, Skeleton, T } from '@/ui';

export default function Circles() {
  const { c } = useTheme();
  const router = useRouter();
  const account = useRecords(s => s.mode === 'account');
  const circles = useCircles();
  if (!account) return (
    <Screen title="Circles">
      <Empty title="Circles need an account" body={server ? 'Your goals work on this phone without one. Create an account when you want to share something with people you trust, and everything you have here comes with you.' : 'This copy of the app is not connected to a server, so accounts and circles are switched off. Everything else works on this phone.'}
        action={server ? 'Create an account' : undefined} onAction={() => router.push('/settings/profile')} />
    </Screen>);
  return (
    <Screen title="Circles" refresh={{ busy: circles.isRefetching, run: () => void circles.refetch() }}>
      {circles.isPending ? <Skeleton /> : null}
      {circles.error ? <Failure message={errorText(circles.error)} onRetry={() => void circles.refetch()} /> : null}
      {circles.data?.length === 0 ? <Empty title="Start with your siblings" body="A circle is a private group. People can only join with a code from you, and they only see what you choose to share." /> : null}
      {circles.data?.length ? <Panel>{circles.data.map((x, i, l) => <Row key={x.id} icon="people" title={x.name} detail={x.archived_at ? 'Archived' : x.latest ? `${x.latest.author}: ${x.latest.text}` : 'No posts yet'} last={i === l.length - 1} onPress={() => router.push({ pathname: '/circle/[id]', params: { id: x.id } })} />)}</Panel> : null}
      {circles.data ? <View style={{ gap: space.m }}>
        <Button title="Create a circle" icon="plus" kind={circles.data.length ? 'quiet' : 'primary'} onPress={() => router.push('/circle/new')} />
        <Button title="Join with a code" kind="quiet" onPress={() => router.push('/circle/join')} />
        <View style={{ flexDirection: 'row', gap: space.s }}><Icon name="lock" size={18} color={c.soft} /><T v="small" color={c.soft} style={{ flex: 1 }}>Your goals, Salah, Quran progress and notes never appear in a circle unless you share a goal yourself.</T></View>
      </View> : null}
    </Screen>
  );
}
