import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useRecords } from '@/data/records';
import { errorText, useSocial, type Post } from '@/data/social';
import { readAvatar } from '@/domain/avatar';
import { AvatarBadge } from '@/scene/Avatar';
import { mix, radius, space, useTheme } from '@/theme';
import { Button, Confirm, Field, Icon, IconButton, Press, T, useHaptic, useToast } from '@/ui';

export function ago(iso: string, now = Date.now()): string {
  const m = Math.floor((now - Date.parse(iso)) / 60_000);
  if (m < 1) return 'Just now';
  if (m < 60) return `${m} min ago`;
  if (m < 24 * 60) return `${Math.floor(m / 60)} h ago`;
  if (m < 7 * 24 * 60) return new Date(iso).toLocaleDateString(undefined, { weekday: 'long' });
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export function PostCard({ post, admin, open, readOnly }: { post: Post; admin: boolean; open?: boolean; readOnly?: boolean }) {
  const { c } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const haptic = useHaptic();
  const me = useRecords(s => s.userId);
  const like = useSocial('like'), edit = useSocial('editPost'), del = useSocial('deletePost'), pin = useSocial('pin');
  const [menu, setMenu] = useState(false);
  const [text, setText] = useState<string | null>(null);
  const mine = post.author_id === me;
  // The count moves at once and settles on the server's answer.
  const wish = like.isPending ? like.variables.liked : post.liked;
  const likes = post.likes + (wish === post.liked ? 0 : wish ? 1 : -1);
  const go = () => router.push({ pathname: '/post/[id]', params: { id: post.id } });
  const fail = { onError: (e: unknown) => toast(errorText(e)) };
  return (
    <View role="article" style={{ gap: space.m, paddingVertical: space.l, borderBottomWidth: open ? 0 : 1, borderColor: c.line }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
        <AvatarBadge a={readAvatar(post.author.avatar)} size={42} />
        <View style={{ flex: 1 }}><T v="strong">{post.author.display_name}</T><T v="small" color={c.soft}>{ago(post.created_at)}{post.edited_at ? ', edited' : ''}{post.pinned_at ? ', pinned' : ''}</T></View>
        <IconButton icon={menu ? 'close' : 'more'} label={menu ? 'Close options' : 'Post options'} onPress={() => { setMenu(!menu); setText(null); }} color={c.soft} />
      </View>
      {post.achievement ? (
        <View style={{ borderRadius: radius.control, backgroundColor: mix(c.surface, c.lamp, 0.16), padding: space.l, flexDirection: 'row', gap: space.m, alignItems: 'center' }}>
          <View style={{ width: 40, height: 48, borderTopLeftRadius: 20, borderTopRightRadius: 20, borderBottomLeftRadius: 4, borderBottomRightRadius: 4, backgroundColor: c.lamp, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" color="#1B1408" /></View>
          <View style={{ flex: 1 }}><T v="heading">{post.achievement.headline}</T><T>{post.achievement.title}</T></View>
        </View>) : null}
      {text !== null ? <View style={{ gap: space.m }}><Field label="Edit post" value={text} onChangeText={setText} multiline maxLength={2000} /><Button title="Save" busy={edit.isPending} disabled={!text.trim() && !post.achievement} onPress={() => edit.mutate({ id: post.id, body: text.trim() }, { ...fail, onSuccess: () => { setText(null); setMenu(false); } })} /></View> : post.body ? <T>{post.body}</T> : null}
      {menu && text === null ? <View style={{ gap: space.s }}>
        {mine && !readOnly ? <Button title="Edit" kind="quiet" onPress={() => setText(post.body)} /> : null}
        {admin && !readOnly ? <Button title={post.pinned_at ? 'Unpin' : 'Pin to the top'} kind="quiet" busy={pin.isPending} onPress={() => pin.mutate({ id: post.id, pinned: !post.pinned_at }, { ...fail, onSuccess: () => setMenu(false) })} /> : null}
        {!mine ? <Report circle={post.circle_id} post={post.id} author={post.author.display_name} authorId={post.author_id} done={() => setMenu(false)} /> : null}
        {mine || admin ? <Confirm title="Delete post" body="The post, its likes and its comments are removed for everyone." action="Delete" busy={del.isPending} onConfirm={() => del.mutate(post.id, { ...fail, onSuccess: () => { toast('Post deleted'); if (open) router.back(); } })} /> : null}
      </View> : null}
      <View style={{ flexDirection: 'row', gap: space.xl }}>
        <Press role="button" selected={wish} disabled={readOnly || like.isPending} label={`${wish ? 'Unlike' : 'Like'}, ${plural(likes, 'like')}`} onPress={() => { haptic('tap'); like.mutate({ id: post.id, liked: !post.liked }, fail); }} style={{ flexDirection: 'row', alignItems: 'center', gap: space.s, opacity: 1 }}><Icon name="heart" color={wish ? c.accent : c.soft} /><T v="label" color={wish ? c.accent : c.soft}>{plural(likes, 'like')}</T></Press>
        <Press label={`Comments, ${post.comments}`} onPress={open ? undefined : go} style={{ flexDirection: 'row', alignItems: 'center', gap: space.s }}><Icon name="comment" color={c.soft} /><T v="label" color={c.soft}>{post.comments ? plural(post.comments, 'comment') : 'Comment'}</T></Press>
      </View>
    </View>
  );
}

export function Report({ circle, post, comment, author, authorId, done }: { circle: string; post?: string; comment?: string; author: string; authorId: string; done: () => void }) {
  const toast = useToast();
  const report = useSocial('report'), block = useSocial('block');
  const [reason, setReason] = useState<string | null>(null);
  const fail = { onError: (e: unknown) => toast(errorText(e)) };
  if (reason !== null) return <View style={{ gap: 12 }}><Field label="What is wrong?" help="The circle's admins will see this." value={reason} onChangeText={setReason} maxLength={300} /><Button title="Send report" disabled={!reason.trim()} busy={report.isPending} onPress={() => report.mutate({ circle_id: circle, reason: reason.trim(), ...(post ? { post_id: post } : { comment_id: comment }) }, { ...fail, onSuccess: () => { toast('Report sent to the admins'); done(); } })} /></View>;
  return <>
    <Button title="Report" kind="quiet" onPress={() => setReason('')} />
    <Confirm title={`Block ${author}`} body={`You will no longer see each other's posts and comments, in any circle. You can undo this under Me, Privacy.`} action="Block" busy={block.isPending} onConfirm={() => block.mutate(authorId, { ...fail, onSuccess: () => { toast(`${author} is blocked`); done(); } })} />
  </>;
}
