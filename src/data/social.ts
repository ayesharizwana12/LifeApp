import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { randomUUID } from 'expo-crypto';
import { useEffect, useRef } from 'react';
import type { SharedProgress } from '@/domain/sharing';
import { today } from '@/domain/dates';
import { useRecords } from './records';
import { db, supabase } from './supabase';
import { isOffline, messageOf } from './sync';

export interface Person { id: string; display_name: string; avatar: unknown }
export interface Circle { id: string; name: string; description: string; theme: string; approval_required: boolean; archived_at: string | null; role: 'owner' | 'admin' | 'member'; latest?: { author: string; text: string } }
export interface Member { user_id: string; role: Circle['role']; status: 'active' | 'pending'; joined_at: string; person: Person }
export interface Achievement { title: string; headline: string }
export interface Post { id: string; circle_id: string; author_id: string; kind: 'text' | 'achievement' | 'reflection'; body: string; achievement: Achievement | null; pinned_at: string | null; created_at: string; edited_at: string | null; author: Person; likes: number; comments: number; liked: boolean }
export interface Comment { id: string; author_id: string; body: string; created_at: string; edited_at: string | null; author: Person }
export interface Challenge { id: string; circle_id: string; title: string; description: string; unit: string; group_target: number; starts_on: string; ends_on: string; created_by: string | null; group_total: number; my_total: number; participants: number; joined: boolean }
export interface Share extends SharedProgress { goal_id: string; circle_id: string; user_id: string; updated_at: string; person?: Person }

const say = (m: string) => (isOffline({ message: m }) ? 'You are offline. Circles need a connection.' : /row-level security|permission denied/i.test(m) ? 'You no longer have access to this.' : m);
async function read<T>(q: PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await q;
  if (error) throw new Error(say(error.message));
  return data as T;
}
export const errorText = (e: unknown) => say(messageOf(e));
const useAccount = () => useRecords(s => (s.mode === 'account' && supabase ? s.userId : null));
const person = 'id, display_name, avatar';

export function useCircles() {
  const me = useAccount();
  return useQuery({
    queryKey: ['circles', me], enabled: !!me,
    queryFn: async () => {
      const rows = await read<{ role: Circle['role']; status: string; circle: Omit<Circle, 'role' | 'latest'> | null }[]>(db().from('circle_members').select('role, status, circle:circles(id, name, description, theme, approval_required, archived_at)').eq('user_id', me!).order('joined_at'));
      const circles = rows.flatMap(r => (r.circle && r.status === 'active' ? [{ ...r.circle, role: r.role } as Circle] : []));
      return Promise.all(circles.map(async c => {
        const [p] = await read<{ body: string; achievement: Achievement | null; author: { display_name: string } }[]>(db().from('posts').select('body, achievement, author:profiles!posts_author_id_fkey(display_name)').eq('circle_id', c.id).order('created_at', { ascending: false }).limit(1));
        return { ...c, latest: p ? { author: p.author.display_name, text: p.body || p.achievement?.headline || '' } : undefined };
      }));
    },
  });
}
export function useCircle(id: string) {
  const all = useCircles();
  return { ...all, data: all.data?.find(c => c.id === id) };
}
/** Who is waiting to be let in: this person themselves, and others at the door of circles they look after. */
export function useWaiting() {
  const me = useAccount(), qc = useQueryClient();
  const q = useQuery({ queryKey: ['waiting', me], enabled: !!me, refetchInterval: 20_000, queryFn: () => read<{ circle_id: string; user_id: string }[]>(db().from('circle_members').select('circle_id, user_id').eq('status', 'pending')) });
  const mine = q.data?.filter(r => r.user_id === me).length ?? 0;
  const before = useRef(mine);
  useEffect(() => { if (mine < before.current) void qc.invalidateQueries({ queryKey: ['circles'] }); before.current = mine; }, [mine, qc]);
  return { mine, atTheDoor: (circle: string) => q.data?.filter(r => r.circle_id === circle && r.user_id !== me).length ?? 0 };
}
export function useMembers(circle: string) {
  const me = useAccount();
  return useQuery({ queryKey: ['members', circle], enabled: !!me, refetchInterval: 20_000, queryFn: () => read<Member[]>(db().from('circle_members').select(`user_id, role, status, joined_at, person:profiles(${person})`).eq('circle_id', circle).order('joined_at')) });
}

type RawPost = Omit<Post, 'likes' | 'comments' | 'liked'> & { post_likes: { count: number }[]; comments: { count: number }[]; mine: { user_id: string }[] };
const postColumns = `id, circle_id, author_id, kind, body, achievement, pinned_at, created_at, edited_at, author:profiles!posts_author_id_fkey(${person}), post_likes(count), comments(count), mine:post_likes(user_id)`;
const shape = ({ post_likes, comments, mine, ...p }: RawPost): Post => ({ ...p, likes: post_likes[0]?.count ?? 0, comments: comments[0]?.count ?? 0, liked: mine.length > 0 });
export const PAGE = 20;
export function usePosts(circle: string, pages: number) {
  const me = useAccount();
  return useQuery({
    queryKey: ['posts', circle, pages], enabled: !!me, refetchInterval: 30_000, placeholderData: old => old,
    queryFn: async () => (await read<RawPost[]>(db().from('posts').select(postColumns).eq('circle_id', circle).eq('mine.user_id', me!).order('pinned_at', { ascending: false, nullsFirst: false }).order('created_at', { ascending: false }).range(0, pages * PAGE - 1))).map(shape),
  });
}
export function usePost(id: string) {
  const me = useAccount();
  return useQuery({ queryKey: ['post', id], enabled: !!me, queryFn: async () => { const [p] = await read<RawPost[]>(db().from('posts').select(postColumns).eq('id', id).eq('mine.user_id', me!)); return p ? shape(p) : null; } });
}
export function useComments(post: string) {
  const me = useAccount();
  return useQuery({ queryKey: ['comments', post], enabled: !!me, refetchInterval: 30_000, queryFn: () => read<Comment[]>(db().from('comments').select(`id, author_id, body, created_at, edited_at, author:profiles!comments_author_id_fkey(${person})`).eq('post_id', post).order('created_at').limit(500)) });
}
export function useShares(circle: string) {
  const me = useAccount();
  return useQuery({ queryKey: ['shares', circle], enabled: !!me, queryFn: () => read<Share[]>(db().from('goal_shares').select(`goal_id, circle_id, user_id, level, title, percent, detail, milestone, updated_at, person:profiles(${person})`).eq('circle_id', circle).order('updated_at', { ascending: false })) });
}
export function useMyShares(goal?: string) {
  const me = useAccount();
  return useQuery({ queryKey: ['my-shares', me, goal ?? 'all'], enabled: !!me, queryFn: () => { const q = db().from('goal_shares').select('goal_id, circle_id, user_id, level, title, percent, detail, milestone, updated_at').eq('user_id', me!); return read<Share[]>(goal ? q.eq('goal_id', goal) : q); } });
}
async function challengesOf(circle: string, me: string): Promise<Challenge[]> {
  const [rows, totals, joined] = await Promise.all([
    read<Challenge[]>(db().from('challenges').select('id, circle_id, title, description, unit, group_target, starts_on, ends_on, created_by').eq('circle_id', circle).order('ends_on', { ascending: false })),
    read<{ challenge_id: string; group_total: number; my_total: number; participants: number }[]>(db().rpc('challenge_totals', { p_circle: circle })),
    read<{ challenge_id: string }[]>(db().from('challenge_participants').select('challenge_id').eq('user_id', me)),
  ]);
  return rows.map(c => ({ ...c, group_total: 0, my_total: 0, participants: 0, ...totals.find(t => t.challenge_id === c.id), joined: joined.some(j => j.challenge_id === c.id) }));
}
export function useChallenges(circle: string) {
  const me = useAccount();
  return useQuery({ queryKey: ['challenges', circle], enabled: !!me, queryFn: () => challengesOf(circle, me!) });
}
export function useMyChallenges() {
  const me = useAccount();
  const circles = useCircles().data;
  return useQuery({ queryKey: ['challenges', 'mine', circles?.map(c => c.id)], enabled: !!me && !!circles?.length, queryFn: async () => { const d = today(); return (await Promise.all(circles!.map(c => challengesOf(c.id, me!)))).flat().filter(c => c.joined && c.starts_on <= d && c.ends_on >= d); } });
}
export function useInvites(circle: string, enabled: boolean) {
  return useQuery({ queryKey: ['invites', circle], enabled, queryFn: () => read<{ id: string; hint: string; expires_at: string; max_uses: number; uses: number; revoked_at: string | null }[]>(db().from('circle_invites').select('id, hint, expires_at, max_uses, uses, revoked_at').eq('circle_id', circle).is('revoked_at', null).gt('expires_at', new Date().toISOString()).order('created_at', { ascending: false })) });
}
export function useReports(circle: string, enabled: boolean) {
  return useQuery({ queryKey: ['reports', circle], enabled, queryFn: () => read<{ id: string; reason: string; post_id: string | null; created_at: string; comment: { post_id: string; body: string } | null; post: { body: string } | null }[]>(db().from('reports').select('id, reason, post_id, created_at, post:posts(body), comment:comments(post_id, body)').eq('circle_id', circle).is('resolved_at', null).order('created_at')) });
}
export function useBlocked() {
  const me = useAccount();
  return useQuery({ queryKey: ['blocks', me], enabled: !!me, queryFn: () => read<{ blocked_id: string; person: Person | null }[]>(db().from('blocks').select(`blocked_id, person:profiles!blocks_blocked_id_fkey(${person})`)) });
}

/** Refreshes a circle straight away when someone else posts, comments or likes. Row rules apply to these messages too.
 * The feed also asks again every 30 seconds, for when this connection is blocked. */
export function useLiveCircle(circle: string) {
  const qc = useQueryClient();
  const me = useAccount();
  useEffect(() => {
    if (!me || !supabase) return;
    let t: ReturnType<typeof setTimeout> | null = null;
    const refresh = () => { if (t) clearTimeout(t); t = setTimeout(() => { for (const k of ['posts', 'comments', 'post']) void qc.invalidateQueries({ queryKey: [k] }); }, 400); };
    const ch = supabase.channel(`circle:${circle}:${randomUUID()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'posts', filter: `circle_id=eq.${circle}` }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'comments' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'post_likes' }, refresh)
      // The server confirms separately once it is really listening. Anything posted before that has to be fetched.
      .on('system', {}, (m: { status?: string }) => { if (m.status === 'ok') refresh(); }).subscribe();
    return () => { if (t) clearTimeout(t); void supabase!.removeChannel(ch); };
  }, [circle, me, qc]);
}

/** Every change to a circle goes through here, then refreshes what it touched. */
export function useSocial<A extends keyof typeof api>(action: A) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Parameters<(typeof api)[A]>[0]) => (api[action] as (x: unknown) => Promise<Awaited<ReturnType<(typeof api)[A]>>>)(input),
    onSettled: () => qc.invalidateQueries(),
    networkMode: 'always',
  });
}
export const newId = randomUUID;
const duplicate = (e: { code?: string } | null) => e?.code === '23505';

const api = {
  createCircle: (x: { name: string; description: string; approval: boolean }) => read<string>(db().rpc('create_circle', { p_name: x.name, p_description: x.description, p_approval: x.approval })),
  updateCircle: (x: { id: string; patch: Partial<Pick<Circle, 'name' | 'description' | 'approval_required' | 'archived_at'>> }) => read<unknown>(db().from('circles').update({ ...x.patch, updated_at: new Date().toISOString() }).eq('id', x.id)),
  join: (code: string) => read<{ status: 'joined' | 'pending' | 'invalid' | 'rate_limited' | 'already_member'; circle_id?: string; name?: string }>(db().rpc('join_circle', { p_code: code })),
  invite: (x: { circle: string; days: number; uses: number }) => read<string>(db().rpc('create_invite', { p_circle: x.circle, p_days: x.days, p_max_uses: x.uses })),
  revoke: (id: string) => read<null>(db().rpc('revoke_invite', { p_invite: id })),
  decide: (x: { circle: string; user: string; accept: boolean }) => read<null>(db().rpc('decide_join_request', { p_circle: x.circle, p_user: x.user, p_accept: x.accept })),
  role: (x: { circle: string; user: string; role: 'admin' | 'member' }) => read<null>(db().rpc('set_member_role', { p_circle: x.circle, p_user: x.user, p_role: x.role })),
  removeMember: (x: { circle: string; user: string }) => read<null>(db().rpc('remove_member', { p_circle: x.circle, p_user: x.user })),
  leave: (circle: string) => read<null>(db().rpc('leave_circle', { p_circle: circle })),
  deleteCircle: (circle: string) => read<null>(db().rpc('delete_circle', { p_circle: circle })),
  /** The id is made before sending, so a retry after a dropped reply can not post twice. */
  async post(x: { id: string; circle_id: string; kind: Post['kind']; body: string; achievement?: Achievement }) {
    const { error } = await db().from('posts').insert(x);
    if (error && !duplicate(error)) throw new Error(say(error.message));
  },
  editPost: (x: { id: string; body: string }) => read<unknown>(db().from('posts').update({ body: x.body, edited_at: new Date().toISOString() }).eq('id', x.id)),
  deletePost: (id: string) => read<unknown>(db().from('posts').delete().eq('id', id)),
  pin: (x: { id: string; pinned: boolean }) => read<null>(db().rpc('pin_post', { p_post: x.id, p_pinned: x.pinned })),
  async like(x: { id: string; liked: boolean }) {
    const me = useRecords.getState().userId!;
    const { error } = x.liked ? await db().from('post_likes').insert({ post_id: x.id }) : await db().from('post_likes').delete().eq('post_id', x.id).eq('user_id', me);
    if (error && !duplicate(error)) throw new Error(say(error.message));
  },
  async comment(x: { id: string; post_id: string; body: string }) {
    const { error } = await db().from('comments').insert(x);
    if (error && !duplicate(error)) throw new Error(say(error.message));
  },
  deleteComment: (id: string) => read<unknown>(db().from('comments').delete().eq('id', id)),
  report: (x: { circle_id: string; post_id?: string; comment_id?: string; reason: string }) => read<unknown>(db().from('reports').insert(x)),
  resolveReport: (id: string) => read<unknown>(db().from('reports').update({ resolved_at: new Date().toISOString() }).eq('id', id)),
  block: (id: string) => read<unknown>(db().from('blocks').insert({ blocked_id: id })),
  unblock: (id: string) => read<unknown>(db().from('blocks').delete().eq('blocked_id', id)),
  share: (x: SharedProgress & { goal_id: string; circle_id: string }) => read<unknown>(db().from('goal_shares').upsert({ ...x, updated_at: new Date().toISOString() }, { onConflict: 'goal_id,circle_id' })),
  unshare: (x: { goal_id: string; circle_id: string }) => read<unknown>(db().from('goal_shares').delete().eq('goal_id', x.goal_id).eq('circle_id', x.circle_id)),
  challenge: (x: Pick<Challenge, 'id' | 'circle_id' | 'title' | 'description' | 'unit' | 'group_target' | 'starts_on' | 'ends_on'>) => read<unknown>(db().from('challenges').insert(x).then(async r => (r.error && !duplicate(r.error) ? r : db().from('challenge_participants').insert({ challenge_id: x.id })))),
  joinChallenge: (id: string) => read<unknown>(db().from('challenge_participants').insert({ challenge_id: id })),
  leaveChallenge: (id: string) => read<unknown>(db().from('challenge_participants').delete().eq('challenge_id', id).eq('user_id', useRecords.getState().userId!)),
  deleteChallenge: (id: string) => read<unknown>(db().from('challenges').delete().eq('id', id)),
  /** Adds to today's contribution. The day has one row, so the total is read first and written back. */
  async contribute(x: { id: string; day: string; value: number }) {
    const rows = await read<{ value: number }[]>(db().from('challenge_entries').select('value').eq('challenge_id', x.id).eq('local_date', x.day));
    const value = Math.max(0, Math.round(((rows[0]?.value ?? 0) + x.value) * 100) / 100);
    await read(db().from('challenge_entries').upsert({ challenge_id: x.id, local_date: x.day, value, updated_at: new Date().toISOString() }, { onConflict: 'challenge_id,user_id,local_date' }));
  },
};
