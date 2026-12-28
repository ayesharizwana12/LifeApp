import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useRecords } from '@/data/records';
import { errorText, newId, useCircle, useComments, useLiveCircle, usePost, useSocial, type Comment, type Post } from '@/data/social';
import { readAvatar } from '@/domain/avatar';
import { ago, PostCard, Report } from '@/features/PostCard';
import { AvatarBadge } from '@/scene/Avatar';
import { space, useTheme } from '@/theme';
import { Button, Confirm, Empty, Failure, Field, IconButton, Screen, Section, Skeleton, T, useToast } from '@/ui';

export default function PostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const post = usePost(id);
  if (post.isPending) return <Screen back><Skeleton lines={5} /></Screen>;
  if (post.error) return <Screen back><Failure message={errorText(post.error)} onRetry={() => void post.refetch()} /></Screen>;
  if (!post.data) return <Screen back><Empty title="This post is gone" body="It was deleted, or you no longer have access to it." /></Screen>;
  return <Thread post={post.data} />;
}
function Thread({ post }: { post: Post }) {
  const { c } = useTheme();
  const comments = useComments(post.id);
  const circle = useCircle(post.circle_id).data;
  const send = useSocial('comment');
  const [text, setText] = useState('');
  const [key, setKey] = useState(newId);
  useLiveCircle(post.circle_id);
  const readOnly = !!circle?.archived_at, admin = !!circle && circle.role !== 'member';
  return (
    <Screen back footer={readOnly ? undefined : <View style={{ gap: space.m }}>
      {send.error ? <Failure message={errorText(send.error)} /> : null}
      <Field label="Add a comment" value={text} onChangeText={setText} maxLength={1000} multiline style={{ minHeight: 50 }} />
      {text.trim() ? <Button title="Send" busy={send.isPending} onPress={() => send.mutate({ id: key, post_id: post.id, body: text.trim() }, { onSuccess: () => { setText(''); setKey(newId()); } })} /> : null}
    </View>}>
      <PostCard post={post} admin={admin} open readOnly={readOnly} />
      <Section title="Comments">
        {comments.isPending ? <Skeleton /> : comments.error ? <Failure message={errorText(comments.error)} onRetry={() => void comments.refetch()} /> : comments.data.length ? comments.data.map(x => <CommentLine key={x.id} x={x} admin={admin} circle={post.circle_id} />) : <T color={c.soft}>No comments yet.</T>}
      </Section>
    </Screen>
  );
}
function CommentLine({ x, admin, circle }: { x: Comment; admin: boolean; circle: string }) {
  const { c } = useTheme();
  const toast = useToast();
  const me = useRecords(s => s.userId);
  const del = useSocial('deleteComment');
  const [menu, setMenu] = useState(false);
  const mine = x.author_id === me;
  return (
    <View style={{ gap: space.s, paddingVertical: space.s }}>
      <View style={{ flexDirection: 'row', gap: space.m }}>
        <AvatarBadge a={readAvatar(x.author.avatar)} size={34} />
        <View style={{ flex: 1 }}><T v="label">{x.author.display_name}<T v="small" color={c.soft}>{`  ${ago(x.created_at)}`}</T></T><T>{x.body}</T></View>
        <IconButton icon={menu ? 'close' : 'more'} label={menu ? 'Close options' : `Options for ${x.author.display_name}'s comment`} onPress={() => setMenu(!menu)} color={c.soft} />
      </View>
      {menu ? <View style={{ gap: space.s }}>
        {!mine ? <Report circle={circle} comment={x.id} author={x.author.display_name} authorId={x.author_id} done={() => setMenu(false)} /> : null}
        {mine || admin ? <Confirm title="Delete comment" body="It is removed for everyone." action="Delete" busy={del.isPending} onConfirm={() => del.mutate(x.id, { onError: e => toast(errorText(e)), onSuccess: () => toast('Comment deleted') })} /> : null}
      </View> : null}
    </View>
  );
}
