import { useState } from 'react';
import { exportData } from '@/data/export';
import { useRecords } from '@/data/records';
import { errorText, useBlocked, useCircles, useMyShares, useSocial } from '@/data/social';
import { useTheme } from '@/theme';
import { Button, Failure, Panel, Press, Row, Screen, Section, Skeleton, T, useToast } from '@/ui';

const levels = { milestone: 'milestones only', percent: 'percentage only', full: 'full progress' };
export default function Privacy() {
  const { c } = useTheme();
  const toast = useToast();
  const account = useRecords(s => s.mode === 'account');
  const shares = useMyShares(), circles = useCircles(), blocked = useBlocked();
  const stop = useSocial('unshare'), unblock = useSocial('unblock');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const save = () => { setBusy(true); setError(null); exportData().then(r => toast(r.circlesIncluded ? 'Your data is ready' : 'Your data is ready, without circle posts because you are offline')).catch((e: unknown) => setError(errorText(e))).finally(() => setBusy(false)); };
  const fail = { onError: (e: unknown) => toast(errorText(e)) };
  return (
    <Screen back title="Privacy and your data">
      <T>Goals, notes, Salah, Quran progress and reflections are private to you. {account ? 'The server refuses to show them to any other person who uses the app.' : 'They are stored on this device and sent nowhere.'}</T>
      {account ? <T v="small" color={c.soft}>Data travels over an encrypted connection. It is not end-to-end encrypted, so whoever runs the server for your family could technically read it.</T> : null}
      {account ? <Section title="What your circles can see">
        {shares.isPending ? <Skeleton /> : shares.error ? <Failure message={errorText(shares.error)} onRetry={() => void shares.refetch()} /> : shares.data.length ? <Panel>{shares.data.map((s, i, l) => <Row key={s.goal_id + s.circle_id} title={s.title} detail={`${circles.data?.find(x => x.id === s.circle_id)?.name ?? 'A circle'}, ${levels[s.level]}`} last={i === l.length - 1} right={<Press label={`Stop sharing ${s.title}`} onPress={() => stop.mutate({ goal_id: s.goal_id, circle_id: s.circle_id }, { ...fail, onSuccess: () => toast(`${s.title} is private again`) })}><T v="label" color={c.danger}>Stop</T></Press>} />)}</Panel> : <T color={c.soft}>No goals are shared. Your circles see your name, your avatar and what you post.</T>}
      </Section> : null}
      {account ? <Section title="Blocked people">{blocked.isPending ? <Skeleton lines={1} /> : blocked.error ? <Failure message={errorText(blocked.error)} onRetry={() => void blocked.refetch()} /> : blocked.data.length ? <Panel>{blocked.data.map((b, i, l) => <Row key={b.blocked_id} title={b.person?.display_name ?? 'Someone'} last={i === l.length - 1} right={<Press label={`Unblock ${b.person?.display_name ?? 'this person'}`} onPress={() => unblock.mutate(b.blocked_id, fail)}><T v="label" color={c.accent}>Unblock</T></Press>} />)}</Panel> : <T color={c.soft}>Nobody is blocked.</T>}</Section> : null}
      <Section title="Your data">{error ? <Failure message={error} /> : null}<Button title="Export everything" kind="quiet" busy={busy} onPress={save} /><T v="small" color={c.soft}>One file with every goal, entry, prayer record and reflection. Keep it somewhere safe, because the file itself is not locked.</T></Section>
    </Screen>
  );
}
