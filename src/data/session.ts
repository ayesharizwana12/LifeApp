import { AppState } from 'react-native';
import { today } from '@/domain/dates';
import { shareOf, type SharedProgress } from '@/domain/sharing';
import { factsFor } from './actions';
import { readAvatar } from '@/domain/avatar';
import { activate, adoptGuest, deactivate, getStore, GUEST, lastActive, preferencesOf, refreshFromStore, setOnWrite, setPreferences, useRecords } from './records';
import { supabaseRemote } from './remote';
import { supabase, db } from './supabase';
import { isOffline, messageOf, syncOnce } from './sync';

let running: Promise<void> | null = null, again = false;
let timer: ReturnType<typeof setTimeout> | null = null, wait = 0;

export function scheduleSync(delay = 800) {
  if (!supabase || useRecords.getState().mode !== 'account') return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => { timer = null; void syncNow(); }, delay);
}
export function syncNow(): Promise<void> {
  if (running) { again = true; return running; }
  running = pass().finally(() => { running = null; if (again) { again = false; scheduleSync(200); } });
  return running;
}
async function pass() {
  const { userId, mode } = useRecords.getState();
  if (!supabase || !userId || mode !== 'account') return;
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error && isOffline(error)) throw error;
    if (data.session?.user.id !== userId) { useRecords.setState({ sync: 'sign_in_needed', syncMessage: 'Sign in again to keep your devices in step. Nothing on this phone is lost.' }); return; }
    useRecords.setState({ sync: 'syncing' });
    const r = await syncOnce(await getStore(), supabaseRemote(supabase), userId);
    if (useRecords.getState().userId !== userId) return;
    await refreshFromStore();
    await publishProfile(userId);
    if (r.pushed || !sharesChecked) { await refreshShares(userId); sharesChecked = true; }
    wait = 0;
    const waiting = useRecords.getState().waiting;
    useRecords.setState(r.failed.length
      ? { sync: 'failed', syncMessage: `${r.failed.length} ${r.failed.length === 1 ? 'change was' : 'changes were'} refused by the server and kept on this phone.` }
      : { sync: waiting ? 'waiting' : 'synced', syncMessage: null });
  } catch (e) {
    useRecords.setState({ sync: isOffline(e) ? 'offline' : 'failed', syncMessage: isOffline(e) ? 'Saved on this phone. It will sync when you are back online.' : messageOf(e) });
    wait = Math.min(wait ? wait * 2 : 5_000, 300_000);
    scheduleSync(wait);
  }
}

/** Sends name and avatar to the profile circles can see, only when they changed. */
async function publishProfile(userId: string) {
  const { name, avatar } = preferencesOf(useRecords.getState().rows);
  if (!name) return;
  const s = await getStore(), key = `profile:${userId}`, next = JSON.stringify([name, avatar]);
  if ((await s.getMeta(key)) === next) return;
  const { error } = await db().from('profiles').update({ display_name: name.slice(0, 40), avatar: readAvatar(avatar), updated_at: new Date().toISOString() }).eq('id', userId);
  if (error) throw error;
  await s.setMeta(key, next);
}

let sharesChecked = false;
/** Brings what circles see in line with the latest progress, at the level the person chose and nothing more. */
async function refreshShares(userId: string) {
  const { data, error } = await db().from('goal_shares').select('goal_id, circle_id, level, title, percent, detail, milestone').eq('user_id', userId);
  if (error) throw error;
  const { goals } = useRecords.getState().rows;
  for (const s of data as (SharedProgress & { goal_id: string; circle_id: string })[]) {
    const goal = goals[s.goal_id];
    if (!goal || goal.deleted_at) {
      if (goal?.deleted_at) await db().from('goal_shares').delete().eq('goal_id', s.goal_id).eq('circle_id', s.circle_id);
      continue;
    }
    const next = shareOf(factsFor(goal), s.level, s.title, today());
    if (next.percent === s.percent && next.detail === s.detail && next.milestone === s.milestone) continue;
    const { error: e } = await db().from('goal_shares').update({ ...next, updated_at: new Date().toISOString() }).eq('goal_id', s.goal_id).eq('circle_id', s.circle_id);
    if (e) throw e;
  }
}

let started = false;
export async function start() {
  if (started) return;
  started = true;
  setOnWrite(() => { if (useRecords.getState().sync === 'synced') useRecords.setState({ sync: 'waiting' }); scheduleSync(); });
  // The last person on this device sees their data straight away, online or not.
  const last = await lastActive();
  if (last) await activate(last.userId, last.mode);
  else useRecords.setState({ mode: 'signed_out' });
  if (!supabase) return;
  scheduleSync(0);
  AppState.addEventListener('change', s => {
    if (s === 'active') { supabase!.auth.startAutoRefresh(); scheduleSync(0); } else supabase!.auth.stopAutoRefresh();
  });
  if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('online', () => scheduleSync(0));
}

export const continueOnDevice = () => activate(GUEST, 'guest');

const friendly = (m: string) =>
  /invalid login/i.test(m) ? 'That email and password do not match an account.'
  : /already registered/i.test(m) ? 'There is already an account with this email. Sign in instead.'
  : /not confirmed/i.test(m) ? 'Confirm your email first. We sent you a code when you signed up.'
  : isOffline({ message: m }) ? 'You seem to be offline. Try again when you have a connection.' : m;
const fail = (error: { message: string }): never => { throw new Error(friendly(error.message)); };

export async function signUp(name: string, email: string, password: string): Promise<'ready' | 'confirm'> {
  const { data, error } = await db().auth.signUp({ email, password, options: { data: { display_name: name } } });
  if (error) fail(error);
  if (!data.session) return 'confirm';
  await enter(data.session.user.id, true);
  setPreferences({ name });
  return 'ready';
}
export async function confirmEmail(email: string, code: string) {
  const { data, error } = await db().auth.verifyOtp({ email, token: code, type: 'signup' });
  if (error || !data.session) fail(error ?? { message: 'That code did not work. Ask for a new one.' });
  await enter(data.session!.user.id, true);
  const name = data.session!.user.user_metadata.display_name as unknown;
  if (typeof name === 'string') setPreferences({ name });
}
export async function signIn(email: string, password: string) {
  const { data, error } = await db().auth.signInWithPassword({ email, password });
  if (error) fail(error);
  await enter(data.session!.user.id, false);
}
export async function requestReset(email: string) {
  const { error } = await db().auth.resetPasswordForEmail(email);
  if (error) fail(error);
}
export async function resetPassword(email: string, code: string, password: string) {
  const { data, error } = await db().auth.verifyOtp({ email, token: code, type: 'recovery' });
  if (error || !data.session) fail(error ?? { message: 'That code did not work. Ask for a new one.' });
  const { error: e2 } = await db().auth.updateUser({ password });
  if (e2) fail(e2);
  await enter(data.session!.user.id, false);
}
async function enter(userId: string, isNew: boolean) {
  sharesChecked = false;
  if (isNew) await adoptGuest(userId);
  // Fetch before showing anything, so a returning person is not sent through onboarding again.
  if (!isNew && !(await (await getStore()).load(userId)).length) {
    try { await syncOnce(await getStore(), supabaseRemote(db()), userId); if (!(await (await getStore()).load(userId)).length) await adoptGuest(userId); } catch { /* the regular sync will report it */ }
  }
  await activate(userId, 'account');
  scheduleSync(0);
}
/** Returns how many changes would be lost, and does nothing, unless `force` is set. */
export async function signOut(force = false): Promise<number> {
  if (useRecords.getState().waiting && !force) {
    await syncNow();
    if (useRecords.getState().waiting) return useRecords.getState().waiting;
  }
  await db().auth.signOut({ scope: 'local' });
  await deactivate({ erase: true });
  return 0;
}
export async function deleteAccount() {
  const { error } = await db().rpc('delete_my_account');
  if (error) fail(error);
  await db().auth.signOut({ scope: 'local' }).catch(() => {});
  await deactivate({ erase: true });
}
export const eraseDevice = () => deactivate({ erase: true });
