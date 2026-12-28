import { Client } from 'pg';
import { client, denied, now, ok, person, row, randomUUID, type Person } from './helpers';

let mina: Person, yusuf: Person, sara: Person, stranger: Person;
let circle: string, goal: string, entry: string, code: string;

beforeAll(async () => {
  [mina, yusuf, sara, stranger] = await Promise.all(['Mina', 'Yusuf', 'Sara', 'Stranger'].map(person)) as [Person, Person, Person, Person];
  goal = randomUUID(); entry = randomUUID();
  await ok(mina.db.from('goals').insert({ id: goal, title: 'Emergency fund', kind: 'outcome', tracking: 'amount', updated_at: now() }).select());
  await ok(mina.db.from('goal_revisions').insert({ id: randomUUID(), goal_id: goal, effective_from: '2027-01-01', recurrence: { type: 'none' }, target: 13780, unit: 'CAD' }).select());
  await ok(mina.db.from('entries').insert({ id: entry, goal_id: goal, local_date: '2027-01-03', value: 265 }).select());
  await ok(mina.db.from('prayer_logs').insert({ id: randomUUID(), local_date: '2027-01-03', prayer: 'fajr', status: 'completed' }).select());
  await ok(mina.db.from('quran_sessions').insert({ id: randomUUID(), local_date: '2027-01-03', pathway: 'steady', minutes: 5, surah: 1, from_ayah: 1, to_ayah: 7, steps: ['read'], reflection: 'private words' }).select());
  await ok(mina.db.from('preferences').insert({ id: randomUUID(), data: { promise: 'secret' } }).select());
  circle = await ok(mina.db.rpc('create_circle', { p_name: 'The Sibling Club' })) as string;
  code = await ok(mina.db.rpc('create_invite', { p_circle: circle })) as string;
});

describe('private records', () => {
  const tables = ['goals', 'goal_revisions', 'entries', 'prayer_logs', 'quran_sessions', 'preferences', 'categories', 'routines'];
  test('a circle member still cannot read any personal table', async () => {
    expect((await ok(yusuf.db.rpc('join_circle', { p_code: code.toLowerCase() })) as { status: string }).status).toBe('joined');
    for (const t of tables) expect(await ok(yusuf.db.from(t).select('*').eq('user_id', mina.id))).toEqual([]);
    for (const t of tables) expect(await ok(stranger.db.from(t).select('*'))).toEqual([]);
  });
  test('knowing the exact id does not help', async () => {
    expect(await ok(yusuf.db.from('goals').select().eq('id', goal))).toEqual([]);
    expect(await ok(yusuf.db.from('goals').update({ title: 'hacked' }).eq('id', goal).select())).toEqual([]);
    expect(await ok(yusuf.db.from('entries').delete().eq('id', entry).select())).toEqual([]);
    await denied(yusuf.db.from('goals').upsert({ id: goal, title: 'hacked', kind: 'task' }).select());
    await denied(yusuf.db.from('goals').insert({ id: randomUUID(), user_id: mina.id, title: 'planted', kind: 'task' }).select());
    expect((await row(mina.db.from('goals').select('title').eq('id', goal).single())).title).toBe('Emergency fund');
  });
  test('a row cannot be attached to someone else\'s goal', async () => {
    await denied(yusuf.db.from('entries').insert({ id: randomUUID(), goal_id: goal, local_date: '2027-01-03' }).select());
    await denied(yusuf.db.from('goals').insert({ id: randomUUID(), parent_id: goal, title: 'child', kind: 'task' }).select());
    await denied(yusuf.db.from('goal_shares').insert({ goal_id: goal, circle_id: circle, level: 'full', title: 'x', detail: 'y' }).select());
  });
  test('signed-out requests get nothing', async () => {
    const anon = client();
    for (const t of [...tables, 'profiles', 'circles', 'posts', 'goal_shares', 'circle_members', 'circle_invites', 'challenge_entries']) expect((await anon.from(t).select('*')).error).not.toBeNull();
    for (const f of ['create_circle', 'delete_my_account']) expect((await anon.rpc(f, f === 'create_circle' ? { p_name: 'x' } : {})).error).not.toBeNull();
  });
});

describe('sharing levels', () => {
  test('sharing a percentage cannot carry an amount', async () => {
    await denied(mina.db.from('goal_shares').insert({ goal_id: goal, circle_id: circle, level: 'percent', title: 'Savings goal', percent: 2, detail: '265 of 13,780 CAD' }).select());
    await ok(mina.db.from('goal_shares').insert({ goal_id: goal, circle_id: circle, level: 'percent', title: 'Savings goal', percent: 2 }).select());
    const seen = await ok(yusuf.db.from('goal_shares').select('*').eq('circle_id', circle));
    expect(seen).toHaveLength(1);
    expect(JSON.stringify(seen)).not.toMatch(/265|13,?780/);
    expect(await ok(stranger.db.from('goal_shares').select('*'))).toEqual([]);
  });
  test('stopping a share removes it for everyone', async () => {
    await ok(mina.db.from('goal_shares').delete().eq('goal_id', goal).select());
    expect(await ok(yusuf.db.from('goal_shares').select('*'))).toEqual([]);
  });
});

describe('invitations', () => {
  test('wrong, revoked and expired codes are refused, and the hash is unreadable', async () => {
    expect(await ok(stranger.db.rpc('join_circle', { p_code: 'AAAAA-AAAAA' }))).toEqual({ status: 'invalid' });
    const c2 = await ok(mina.db.rpc('create_invite', { p_circle: circle })) as string;
    const [inv] = await ok(mina.db.from('circle_invites').select('id').eq('hint', c2.slice(-2)).order('created_at', { ascending: false }).limit(1)) as { id: string }[];
    await ok(mina.db.rpc('revoke_invite', { p_invite: inv!.id }));
    expect(await ok(stranger.db.rpc('join_circle', { p_code: c2 }))).toEqual({ status: 'invalid' });
    expect((await mina.db.from('circle_invites').select('code_hash')).error).not.toBeNull();
    expect(await ok(yusuf.db.from('circle_invites').select('id'))).toEqual([]);
    await denied(yusuf.db.rpc('create_invite', { p_circle: circle }));
  });
  test('a single-use code works for one person even when two try at once', async () => {
    const one = await ok(mina.db.rpc('create_invite', { p_circle: circle, p_max_uses: 1 })) as string;
    const [a, b] = await Promise.all([person('A'), person('B')]);
    const r = await Promise.all([a, b].map(p => ok(p.db.rpc('join_circle', { p_code: one })))) as { status: string }[];
    expect(r.map(x => x.status).sort()).toEqual(['invalid', 'joined']);
  });
  test('guessing is cut off after ten tries', async () => {
    const g = await person('Guesser');
    const seen: string[] = [];
    for (let i = 0; i < 11; i++) seen.push((await ok(g.db.rpc('join_circle', { p_code: `ZZZZZ-ZZZZ${i % 10}` })) as { status: string }).status);
    expect(seen.slice(0, 10).every(s => s === 'invalid')).toBe(true);
    expect(seen[10]).toBe('rate_limited');
  });
  test('approval keeps a person out until an admin accepts', async () => {
    await ok(mina.db.from('circles').update({ approval_required: true }).eq('id', circle).select());
    expect((await ok(sara.db.rpc('join_circle', { p_code: code })) as { status: string }).status).toBe('pending');
    expect(await ok(sara.db.from('circles').select('*'))).toEqual([]);
    expect(await ok(sara.db.from('posts').select('*'))).toEqual([]);
    await denied(sara.db.rpc('decide_join_request', { p_circle: circle, p_user: sara.id, p_accept: true }));
    await denied(sara.db.from('circle_members').update({ status: 'active' }).eq('user_id', sara.id).select());
    await ok(mina.db.rpc('decide_join_request', { p_circle: circle, p_user: sara.id, p_accept: true }));
    expect(await ok(sara.db.from('circles').select('name'))).toEqual([{ name: 'The Sibling Club' }]);
  });
});

describe('feed', () => {
  let post: string;
  test('members see, like and comment; strangers see nothing', async () => {
    post = randomUUID();
    await ok(mina.db.from('posts').insert({ id: post, circle_id: circle, kind: 'achievement', body: 'Done!', achievement: { title: 'Gym', headline: '4 of 4 this week' } }).select());
    await ok(yusuf.db.from('post_likes').insert({ post_id: post }).select());
    expect((await yusuf.db.from('post_likes').insert({ post_id: post })).error?.code).toBe('23505');
    await ok(yusuf.db.from('comments').insert({ post_id: post, body: 'Proud of you' }).select());
    const [p] = await ok(sara.db.from('posts').select('body, author:profiles!posts_author_id_fkey(display_name), post_likes(count), comments(count)').eq('id', post)) as unknown as { author: { display_name: string }; post_likes: { count: number }[]; comments: { count: number }[] }[];
    expect(p!.author.display_name).toBe('Mina');
    expect(p!.post_likes[0]!.count).toBe(1);
    expect(p!.comments[0]!.count).toBe(1);
    for (const t of ['posts', 'comments', 'post_likes', 'circle_members']) expect(await ok(stranger.db.from(t).select('*'))).toEqual([]);
    await denied(stranger.db.from('comments').insert({ post_id: post, body: 'hi' }).select());
    await denied(stranger.db.from('posts').insert({ circle_id: circle, body: 'hi' }).select());
    expect(await ok(stranger.db.from('profiles').select('display_name'))).toEqual([{ display_name: 'Stranger' }]);
  });
  test('retrying a post after a dropped connection does not duplicate it', async () => {
    expect((await mina.db.from('posts').insert({ id: post, circle_id: circle, body: 'again' })).error?.code).toBe('23505');
  });
  test('nobody can edit another person\'s words or post as them', async () => {
    expect(await ok(yusuf.db.from('posts').update({ body: 'changed' }).eq('id', post).select())).toEqual([]);
    await denied(yusuf.db.from('posts').insert({ circle_id: circle, body: 'x', author_id: mina.id }).select());
    await denied(yusuf.db.from('posts').update({ pinned_at: now() }).eq('id', post).select());
    expect(await ok(yusuf.db.from('posts').delete().eq('id', post).select())).toEqual([]);
    await denied(yusuf.db.rpc('pin_post', { p_post: post, p_pinned: true }));
  });
  test('blocking hides posts both ways', async () => {
    await ok(sara.db.from('blocks').insert({ blocked_id: mina.id }).select());
    expect(await ok(sara.db.from('posts').select('id').eq('author_id', mina.id))).toEqual([]);
    const sp = randomUUID();
    await ok(sara.db.from('posts').insert({ id: sp, circle_id: circle, body: 'hello' }).select());
    expect(await ok(mina.db.from('posts').select('id').eq('id', sp))).toEqual([]);
    await ok(sara.db.from('blocks').delete().eq('blocked_id', mina.id).select());
  });
  test('reports reach admins only', async () => {
    await ok(yusuf.db.from('reports').insert({ circle_id: circle, post_id: post, reason: 'test' }).select());
    expect(await ok(mina.db.from('reports').select('reason'))).toHaveLength(1);
    expect(await ok(sara.db.from('reports').select('reason'))).toEqual([]);
  });
});

describe('challenges', () => {
  test('the group sees one total and never another person\'s numbers', async () => {
    const id = randomUUID();
    const day = new Date().toISOString().slice(0, 10);
    const end = new Date(Date.now() + 9 * 864e5).toISOString().slice(0, 10);
    await ok(mina.db.from('challenges').insert({ id, circle_id: circle, title: 'Read 100 pages', unit: 'pages', group_target: 100, starts_on: day, ends_on: end }).select());
    await denied(yusuf.db.from('challenge_entries').insert({ challenge_id: id, local_date: day, value: 5 }).select());
    for (const [p, v] of [[mina, 12], [yusuf, 30]] as const) {
      await ok(p.db.from('challenge_participants').insert({ challenge_id: id }).select());
      await ok(p.db.from('challenge_entries').upsert({ challenge_id: id, local_date: day, value: v }).select());
    }
    await denied(yusuf.db.from('challenge_entries').upsert({ challenge_id: id, local_date: '2020-01-01', value: 5 }).select());
    const [t] = await ok(yusuf.db.rpc('challenge_totals', { p_circle: circle })) as { group_total: number; my_total: number; participants: number }[];
    expect(t).toMatchObject({ group_total: 42, my_total: 30, participants: 2 });
    expect(await ok(yusuf.db.from('challenge_entries').select('user_id, value'))).toEqual([{ user_id: yusuf.id, value: 30 }]);
    expect(await ok(stranger.db.rpc('challenge_totals', { p_circle: circle }))).toEqual([]);
  });
});

describe('sync rules', () => {
  test('an older change arriving late does not overwrite a newer one', async () => {
    const id = randomUUID();
    await ok(sara.db.from('categories').upsert({ id, name: 'New', icon: 'leaf', color: 'moss', updated_at: '2026-01-02T10:00:00Z' }).select());
    const r = await ok(sara.db.from('categories').upsert({ id, name: 'Old', icon: 'leaf', color: 'moss', updated_at: '2026-01-02T09:00:00Z' }).select());
    expect(r).toEqual([]);
    expect((await row(sara.db.from('categories').select('name').eq('id', id).single())).name).toBe('New');
  });
});

describe('leaving', () => {
  test('leaving removes access and shares, and ownership passes on', async () => {
    await ok(mina.db.from('goal_shares').insert({ goal_id: goal, circle_id: circle, level: 'milestone', title: 'Savings', milestone: 'Started' }).select());
    await ok(mina.db.rpc('leave_circle', { p_circle: circle }));
    expect(await ok(mina.db.from('circles').select('id'))).toEqual([]);
    expect(await ok(yusuf.db.from('goal_shares').select('*'))).toEqual([]);
    expect((await row(yusuf.db.from('circle_members').select('role').eq('user_id', yusuf.id).single())).role).toBe('owner');
  });
  test('deleting an account removes the login and every row', async () => {
    await ok(mina.db.rpc('delete_my_account'));
    expect((await client().auth.signInWithPassword({ email: mina.email, password: 'correct-horse-battery' })).error).not.toBeNull();

    const pg = new Client({ connectionString: process.env.TEST_DB_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres' });
    await pg.connect();
    const cols = await pg.query(`select table_name, column_name from information_schema.columns where table_schema = 'public' and data_type = 'uuid' and column_name in ('user_id','author_id','created_by','reporter_id','blocker_id','blocked_id') union select 'profiles','id'`);
    for (const { table_name, column_name } of cols.rows) {
      const { rows } = await pg.query(`select count(*)::int n from public.${table_name} where ${column_name} = $1`, [mina.id]);
      expect([table_name, rows[0].n]).toEqual([table_name, 0]);
    }
    await pg.end();
  });
});
