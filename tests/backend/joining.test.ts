import { addressOf, idOf, newKey } from '../../src/domain/codes';
import { randomBytes } from 'node:crypto';
import { client, denied, firstCode, KEY, now, ok, person, randomUUID, signUp, sql, URL, type Person } from './helpers';

let owner: Person, circle: string;
const invite = (uses = 10) => ok(owner.db.rpc('create_invite', { p_circle: circle, p_max_uses: uses })) as Promise<string>;

beforeAll(async () => {
  owner = await person('Owner');
  circle = await ok(owner.db.rpc('create_circle', { p_name: 'Family' })) as string;
});

describe('getting in', () => {
  test('without a working code no account is made, whatever is sent', async () => {
    const closed = await invite(), late = await invite();
    const [{ id }] = await ok(owner.db.from('circle_invites').select('id').eq('hint', closed.slice(-2)).limit(1)) as [{ id: string }];
    await ok(owner.db.rpc('revoke_invite', { p_invite: id }));
    await sql(`update public.circle_invites set expires_at = now() - interval '1 second' where code_hash = private.code_hash($1)`, [late]);
    const name = `Stranger ${randomUUID().slice(0, 8)}`;
    for (const code of [undefined, '', '-', 'AAAAA-AAAAA', closed, late]) {
      expect((await signUp(client(), name, code)).error).not.toBeNull();
      if (code) expect(await ok(client().rpc('check_code', { p_code: code }))).toEqual({ status: 'invalid' });
    }
    expect((await client().auth.signUp({ email: 'someone@gmail.com', password: 'a-long-password', options: { data: { display_name: name } } })).error).not.toBeNull();
    expect((await client().auth.signInAnonymously()).error).not.toBeNull();
    expect(await sql(`select 1 from public.profiles where display_name = $1 union all select 1 from auth.users where email = 'someone@gmail.com' or is_anonymous`, [name])).toEqual([]);
  });
  test('the first code works once', async () => {
    const code = await firstCode();
    const r = await Promise.all(['A', 'B', 'C'].map(n => signUp(client(), n, code)));
    expect(r.filter(x => x.data.session)).toHaveLength(1);
    expect(await ok(client().rpc('check_code', { p_code: code }))).toEqual({ status: 'invalid' });
  });
  test('the last place of a code goes to one person when several try together', async () => {
    const code = await invite(1);
    const r = await Promise.all(['A', 'B', 'C', 'D'].map(n => signUp(client(), n, code)));
    expect(r.filter(x => x.data.session)).toHaveLength(1);
  });
  test('a leaked code lets a stranger ask, and nothing more, until an admin says yes', async () => {
    await ok(owner.db.from('posts').insert({ circle_id: circle, body: 'For family only' }).select());
    const code = await invite();
    expect(await ok(client().rpc('check_code', { p_code: code.toLowerCase() }))).toEqual({ status: 'ok', circle: 'Family', approval: true });
    const thief = await person('Thief', code);
    for (const t of ['circles', 'posts', 'comments', 'goal_shares', 'challenges']) expect(await ok(thief.db.from(t).select('*'))).toEqual([]);
    expect(await ok(thief.db.from('circle_invites').select('id'))).toEqual([]);
    expect(await ok(thief.db.from('profiles').select('id'))).toEqual([{ id: thief.id }]);
    expect(await ok(thief.db.from('circle_members').select('user_id').neq('user_id', thief.id))).toEqual([]);
    await denied(thief.db.from('posts').insert({ circle_id: circle, body: 'hello' }).select());
    await denied(thief.db.rpc('create_invite', { p_circle: circle }));
    await denied(thief.db.rpc('decide_join_request', { p_circle: circle, p_user: thief.id, p_accept: true }));
    const waiting = await ok(owner.db.from('circle_members').select('person:profiles(display_name)').eq('circle_id', circle).eq('status', 'pending')) as unknown[];
    expect(waiting).toContainEqual({ person: { display_name: 'Thief' } });
    await ok(owner.db.rpc('decide_join_request', { p_circle: circle, p_user: thief.id, p_accept: false }));
    expect(await ok(thief.db.from('circle_members').select('*'))).toEqual([]);
  });
  test('someone let in sees the circle, and still not anyone\'s private records', async () => {
    const sibling = await person('Sibling', await invite());
    await ok(owner.db.rpc('decide_join_request', { p_circle: circle, p_user: sibling.id, p_accept: true }));
    expect(await ok(sibling.db.from('posts').select('body'))).toEqual([{ body: 'For family only' }]);
    await ok(owner.db.from('goals').insert({ id: randomUUID(), title: 'Private', kind: 'task', updated_at: now() }).select());
    expect(await ok(sibling.db.from('goals').select('*'))).toEqual([]);
  });
  test('the code is not kept with the account', async () => {
    const p = await person('Tidy');
    const { data } = await p.db.auth.getUser();
    expect(data.user!.user_metadata).not.toHaveProperty('code');
  });
});

describe('getting back in', () => {
  const enter = (key: string) => { const db = client(); return db.auth.signInWithPassword({ email: addressOf(key), password: key }).then(r => ({ db, ...r })); };
  test('the key opens the same account on another phone, and a wrong one does not', async () => {
    const p = await person('Traveller');
    await ok(p.db.from('goals').insert({ id: randomUUID(), title: 'Mine', kind: 'task', updated_at: now() }).select());
    const second = await enter(p.key);
    expect(second.data.user!.id).toBe(p.id);
    expect(await ok(second.db.from('goals').select('title'))).toEqual([{ title: 'Mine' }]);
    expect((await enter(newKey(randomBytes, p.key.slice(0, 6)))).error).not.toBeNull();
  });
  test('making a new key stops the old one and signs out other phones', async () => {
    const p = await person('Changer');
    const lost = await enter(p.key), key = newKey(randomBytes, idOf(addressOf(p.key))!);
    expect((await p.db.auth.updateUser({ password: key })).error).toBeNull();
    expect((await enter(p.key)).error).not.toBeNull();
    expect((await enter(key)).data.user!.id).toBe(p.id);
    expect((await lost.db.auth.refreshSession()).error).not.toBeNull();
    expect((await p.db.auth.refreshSession()).error).toBeNull();
  });
  test('whoever runs the server can replace a lost key, and nobody can through the app', async () => {
    const name = `Lost ${randomUUID().slice(0, 8)}`, p = await person(name);
    const [{ key }] = await sql<{ key: string }>('select private.new_key_for($1) as key', [name.toLowerCase()]) as [{ key: string }];
    expect(key).toMatch(/^(\w{5}-){3}\w{5}$/);
    const back = await enter(key.replace(/-/g, ''));
    expect(back.data.user!.id).toBe(p.id);
    expect((await enter(p.key)).error).not.toBeNull();
    expect((await p.db.auth.refreshSession()).error).not.toBeNull();
    await person(name);
    await expect(sql('select private.new_key_for($1)', [name])).rejects.toThrow(/2 people are called/);
    for (const [f, body] of [['new_key_for', { p_name: name }], ['first_code', {}], ['random_text', { p_length: 5 }]] as const)
      for (const profile of ['private', 'public']) {
        const token = (await back.db.auth.getSession()).data.session!.access_token;
        const r = await fetch(`${URL}/rest/v1/rpc/${f}`, { method: 'POST', headers: { apikey: KEY, authorization: `Bearer ${token}`, 'content-type': 'application/json', 'content-profile': profile }, body: JSON.stringify(body) });
        expect(r.ok).toBe(false);
      }
  });
});
