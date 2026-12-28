import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Share, View } from 'react-native';
import { brand } from '@/config/brand';
import { canShare, siteAddress } from '@/data/install';
import { useRecords } from '@/data/records';
import { errorText, useCircle, useInvites, useMembers, useReports, useSocial, type Circle, type Member } from '@/data/social';
import { readAvatar } from '@/domain/avatar';
import { AvatarBadge } from '@/scene/Avatar';
import { radius, space, useTheme } from '@/theme';
import { Button, Confirm, Empty, Failure, Field, Panel, Press, Row, Screen, Section, Skeleton, T, Toggle, useToast } from '@/ui';

const roles = { owner: 'Owner', admin: 'Admin', member: 'Member' };
export default function ManageCircle() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const circle = useCircle(id);
  if (circle.isPending) return <Screen back><Skeleton /></Screen>;
  if (circle.error) return <Screen back><Failure message={errorText(circle.error)} onRetry={() => void circle.refetch()} /></Screen>;
  if (!circle.data) return <Screen back><Empty title="You are not in this circle" body="It may have been deleted, or you may have left it." action="Back to circles" onAction={() => router.dismissTo('/circles')} /></Screen>;
  return <Manage key={circle.data.id} x={circle.data} />;
}

function Manage({ x }: { x: Circle }) {
  const { c } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const me = useRecords(s => s.userId);
  const admin = x.role !== 'member';
  const members = useMembers(x.id), invites = useInvites(x.id, admin), reports = useReports(x.id, admin);
  const invite = useSocial('invite'), revoke = useSocial('revoke'), decide = useSocial('decide'), update = useSocial('updateCircle'), leave = useSocial('leave'), del = useSocial('deleteCircle'), resolve = useSocial('resolveReport');
  const [name, setName] = useState(x.name);
  const [description, setDescription] = useState(x.description);
  const [open, setOpen] = useState<string | null>(null);
  const fail = { onError: (e: unknown) => toast(errorText(e)) };
  const code = invite.data;
  const site = siteAddress();
  const message = `Join "${x.name}" on ${brand.name}. ${site ? `Open ${site} on your phone and follow the steps, then` : 'Open the app and'} enter this code: ${code}`;
  const active = (members.data ?? []).filter(m => m.status === 'active'), pending = (members.data ?? []).filter(m => m.status === 'pending');
  return (
    <Screen back title={x.name} right={<Button title="Open circle" kind="plain" onPress={() => router.dismissTo({ pathname: '/circle/[id]', params: { id: x.id } })} />}>
      {admin && !x.archived_at ? <Section title="Invite someone">
        {code ? <View style={{ gap: space.m }}>
          <View style={{ backgroundColor: c.tint, borderRadius: radius.panel, padding: space.xl, gap: space.s }}><T v="title" center selectable testID="invite-code">{code}</T><T v="small" center color={c.soft}>Works for 7 days and up to 10 people. {x.approval_required ? 'You let each person in yourself.' : 'Anyone who has it gets straight in.'} It is shown only now, so copy or send it before you leave.</T></View>
          <View style={{ flexDirection: 'row', gap: space.m }}>
            <Button title="Copy code" kind="quiet" style={{ flex: 1 }} onPress={() => void Clipboard.setStringAsync(code).then(() => toast('Code copied'), () => toast('Copying is not allowed here. Select the code instead.'))} />
            {canShare ? <Button title="Send" style={{ flex: 1 }} onPress={() => void Share.share({ message }).catch(() => {})} /> : null}
          </View>
        </View> : <><T color={c.soft}>One code can bring in everyone. They type it with their name, and need no email or password.</T><Button title="Make an invitation code" busy={invite.isPending} onPress={() => invite.mutate({ circle: x.id, days: 7, uses: 10 }, fail)} /></>}
        {invites.data?.length ? <Panel style={{ marginTop: space.m }}>{invites.data.map((v, i, l) => <Row key={v.id} title={`Code ending ${v.hint}`} detail={`Used ${v.uses} of ${v.max_uses}, until ${new Date(v.expires_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`} last={i === l.length - 1} right={<Press label={`Close code ending ${v.hint}`} onPress={() => revoke.mutate(v.id, { ...fail, onSuccess: () => { invite.reset(); toast('That code no longer works'); } })}><T v="label" color={c.danger}>Close</T></Press>} />)}</Panel> : null}
      </Section> : null}

      {pending.length && admin ? <Section title="Waiting to join"><T color={c.soft}>Anyone who has the code can type any name. Check with the person before you let them in.</T><Panel>{pending.map((m, i) => <Row key={m.user_id} title={m.person.display_name} last={i === pending.length - 1} right={<View style={{ flexDirection: 'row', gap: space.l }}>{[true, false].map(ok => <Press key={String(ok)} label={`${ok ? 'Accept' : 'Decline'} ${m.person.display_name}`} onPress={() => decide.mutate({ circle: x.id, user: m.user_id, accept: ok }, fail)}><T v="label" color={ok ? c.accent : c.danger}>{ok ? 'Accept' : 'Decline'}</T></Press>)}</View>} />)}</Panel></Section> : null}

      <Section title="People">
        {members.isPending ? <Skeleton /> : members.error ? <Failure message={errorText(members.error)} onRetry={() => void members.refetch()} /> : <Panel>{active.map((m, i) => <Person key={m.user_id} m={m} x={x} me={me!} last={i === active.length - 1} open={open === m.user_id} onOpen={() => setOpen(open === m.user_id ? null : m.user_id)} />)}</Panel>}
      </Section>

      {reports.data?.length ? <Section title="Reports"><Panel>{reports.data.map((r, i, l) => <View key={r.id} style={{ paddingVertical: space.m, gap: space.xs, borderBottomWidth: i === l.length - 1 ? 0 : 1, borderColor: c.line }}><T>{r.reason}</T><T v="small" color={c.soft} numberOfLines={2}>{r.post?.body || r.comment?.body || 'The reported item was removed.'}</T>
        <View style={{ flexDirection: 'row', gap: space.xl }}>{r.post_id ?? r.comment?.post_id ? <Press label="Open the post" onPress={() => router.push({ pathname: '/post/[id]', params: { id: (r.post_id ?? r.comment?.post_id)! } })}><T v="label" color={c.accent}>Open the post</T></Press> : null}<Press label="Mark as handled" onPress={() => resolve.mutate(r.id, fail)}><T v="label" color={c.accent}>Mark as handled</T></Press></View></View>)}</Panel></Section> : null}

      {admin ? <Section title="Details"><View style={{ gap: space.l }}>
        <Field label="Name" value={name} onChangeText={setName} maxLength={50} /><Field label="Description" value={description} onChangeText={setDescription} maxLength={300} multiline />
        {name !== x.name || description !== x.description ? <Button title="Save details" disabled={!name.trim()} busy={update.isPending} onPress={() => update.mutate({ id: x.id, patch: { name: name.trim(), description: description.trim() } }, { ...fail, onSuccess: () => toast('Details saved') })} /> : null}
        <Toggle label="Approve people before they join" help="Keep this on. It is what stops a stranger who finds a code." value={x.approval_required} onChange={approval_required => update.mutate({ id: x.id, patch: { approval_required } }, fail)} />
        <Button title={x.archived_at ? 'Reopen circle' : 'Archive circle'} kind="quiet" onPress={() => update.mutate({ id: x.id, patch: { archived_at: x.archived_at ? null : new Date().toISOString() } }, { ...fail, onSuccess: () => toast(x.archived_at ? 'The circle is open again' : 'The circle is archived. Everyone can still read it.') })} />
      </View></Section> : null}
      {x.role === 'owner'
        ? <Confirm title="Delete circle" body="All posts, comments, shared goals and challenges in it are removed for everyone. Personal goals are not touched." action="Delete" busy={del.isPending} onConfirm={() => del.mutate(x.id, { ...fail, onSuccess: () => { toast(`${x.name} is deleted`); router.dismissTo('/circles'); } })} />
        : <Confirm title="Leave circle" body="You lose access to it, and the goals you shared here stop being visible. Your posts stay unless you delete them first." action="Leave" busy={leave.isPending} onConfirm={() => leave.mutate(x.id, { ...fail, onSuccess: () => { toast(`You left ${x.name}`); router.dismissTo('/circles'); } })} />}
    </Screen>
  );
}

function Person({ m, x, me, last, open, onOpen }: { m: Member; x: Circle; me: string; last: boolean; open: boolean; onOpen: () => void }) {
  const { c } = useTheme();
  const toast = useToast();
  const role = useSocial('role'), remove = useSocial('removeMember');
  const canRemove = m.user_id !== me && m.role !== 'owner' && (x.role === 'owner' || (x.role === 'admin' && m.role === 'member'));
  const fail = { onError: (e: unknown) => toast(errorText(e)) };
  const line = <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: 60 }}><AvatarBadge a={readAvatar(m.person.avatar)} size={40} /><T style={{ flex: 1 }}>{m.person.display_name}{m.user_id === me ? ' (you)' : ''}</T><T v="small" color={c.soft}>{roles[m.role]}</T></View>;
  return (
    <View style={{ borderBottomWidth: last ? 0 : 1, borderColor: c.line }}>
      {canRemove ? <Press label={`${m.person.display_name}, ${roles[m.role]}`} expanded={open} onPress={onOpen}>{line}</Press> : line}
      {open && canRemove ? <View style={{ gap: space.m, paddingBottom: space.l }}>
        {x.role === 'owner' ? <Button title={m.role === 'admin' ? 'Make a member' : 'Make an admin'} kind="quiet" busy={role.isPending} onPress={() => role.mutate({ circle: x.id, user: m.user_id, role: m.role === 'admin' ? 'member' : 'admin' }, fail)} /> : null}
        <Confirm title={`Remove ${m.person.display_name}`} body="They lose access to this circle straight away. They can only return with a new code." action="Remove" busy={remove.isPending} onConfirm={() => remove.mutate({ circle: x.id, user: m.user_id }, { ...fail, onSuccess: () => toast(`${m.person.display_name} is removed`) })} />
      </View> : null}
    </View>
  );
}
