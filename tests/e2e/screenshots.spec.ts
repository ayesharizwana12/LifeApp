import { randomUUID } from 'node:crypto';
import { person, ok, type Person } from '../backend/helpers';
import { button, device, expect, field, useKey, tab, text } from './app';
import { test, type Page } from '@playwright/test';

/** Not a check: draws the screens with believable data for a visual review. SCREENSHOTS=folder npx playwright test screenshots */
const out = process.env.SCREENSHOTS;
test.skip(!out, 'Set SCREENSHOTS to a folder');
const day = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const at = () => new Date().toISOString();

async function seed(p: Person, name: string, avatar: object, theme: string) {
  await ok(p.db.from('preferences').upsert({ id: randomUUID(), updated_at: at(), data: { onboarded: true, name, avatar, theme, wordOfYear: 'Steady', promise: 'I will keep going gently, even on small days.', faith: { enabled: true, place: { name: 'Toronto', lat: 43.6532, lng: -79.3832, timeZone: 'America/Toronto' }, method: 'NorthAmerica', asr: 'standard', adjust: {}, extras: ['witr', 'adhkar_morning'] } } }));
  await ok(p.db.from('profiles').update({ display_name: name, avatar }).eq('id', p.id));
  const areas = [['Gym and fitness', 'dumbbell', 'coral'], ['Health and wellness', 'drop', 'sky'], ['Personal finance', 'coin', 'amber'], ['Reading and knowledge', 'book', 'garnet'], ['Family and relationships', 'people', 'rose']].map(([n, icon, color], sort) => ({ id: randomUUID(), name: n, icon, color, sort, is_sensitive: sort === 1 || sort === 2, updated_at: at() }));
  await ok(p.db.from('categories').insert(areas));
  const goals: [string, string, string, number, object, number, string | null, string, number][] = [
    ['Go to the gym', 'habit', 'check', 0, { type: 'per_week', times: 4 }, 1, null, 'morning', 0.6], ['Drink water', 'habit', 'count', 1, { type: 'daily' }, 8, 'glasses', 'anytime', 0.85],
    ['Read', 'habit', 'count', 3, { type: 'daily' }, 10, 'pages', 'evening', 0.7], ['Call Nani', 'habit', 'check', 4, { type: 'per_week', times: 1 }, 1, null, 'afternoon', 0.25],
    ['Five unassisted pull-ups', 'outcome', 'measure', 0, { type: 'none' }, 5, 'pull-ups', 'anytime', 0], ['Annual savings', 'outcome', 'amount', 2, { type: 'none' }, 13780, 'CAD', 'anytime', 0], ['Renew passport', 'task', 'check', 4, { type: 'once', date: day(0) }, 1, null, 'anytime', 0]];
  for (const [title, kind, tracking, area, recurrence, target, unit, time_of_day, rate] of goals) {
    const id = randomUUID();
    await ok(p.db.from('goals').insert({ id, title, kind, tracking, category_id: areas[area]!.id, time_of_day, horizon: kind === 'outcome' ? 'year' : 'none', updated_at: at() }));
    await ok(p.db.from('goal_revisions').insert({ id: randomUUID(), goal_id: id, effective_from: day(-110), recurrence, target, unit, updated_at: at() }));
    const entries = kind === 'habit' ? Array.from({ length: 110 }, (_, i) => i).filter(i => ((i * 7919 + title.length * 31) % 100) / 100 < rate).map(i => [day(-i), i === 0 && tracking === 'count' ? target / 2 : target]) : title.startsWith('Five') ? [[day(-60), 1], [day(-20), 3]] : title.startsWith('Annual') ? [[day(-80), 4200], [day(-30), 3100], [day(-6), 1500]] : [];
    if (entries.length) await ok(p.db.from('entries').insert(entries.map(([local_date, value]) => ({ id: randomUUID(), goal_id: id, local_date, value, occurred_at: at(), updated_at: at() }))));
  }
  await ok(p.db.from('prayer_logs').insert(Array.from({ length: 14 }, (_, i) => ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].filter((_x, k) => (i * 5 + k * 3) % 7 !== 0 && (i > 0 || k < 2)).map(prayer => ({ id: randomUUID(), local_date: day(-i), prayer, status: i === 5 ? 'excused' : 'completed', updated_at: at() }))).flat()));
}

test('screens', async ({ browser }) => {
  test.setTimeout(170_000);
  const [a, y, m] = await Promise.all([person('Aisha'), person('Yusuf'), person('Maryam')]);
  const hijab = { skin: '#DBA37C', cover: 'hijab', coverColor: '#0E614C', outfit: 'abaya', outfitColor: '#13302F', face: 'smile' }, boy = { skin: '#C1855C', hair: 'curls', hairColor: '#1C1512', beard: 'short', outfit: 'hoodie', outfitColor: '#38518B', extra: 'glasses' }, girl = { skin: '#EBC0A0', hair: 'long', hairColor: '#3A2418', outfit: 'kameez', outfitColor: '#D9952B', face: 'bright' };
  await Promise.all([seed(a, 'Aisha', hijab, 'becoming'), seed(y, 'Yusuf', boy, 'adventure'), seed(m, 'Maryam', girl, 'bloom')]);
  const circle = await ok(a.db.rpc('create_circle', { p_name: 'The siblings', p_description: 'Cheering each other on this winter', p_approval: false })) as string;
  const code = await ok(a.db.rpc('create_invite', { p_circle: circle, p_days: 7, p_max_uses: 10 })) as string;
  await ok(y.db.rpc('join_circle', { p_code: code })); await ok(m.db.rpc('join_circle', { p_code: code }));
  const post = randomUUID();
  await ok(y.db.from('posts').insert({ id: post, circle_id: circle, kind: 'achievement', body: 'Three clean ones today. The bar is no longer my enemy.', achievement: { title: 'Five unassisted pull-ups', headline: 'Passed 50%' } }));
  await ok(m.db.from('posts').insert({ id: randomUUID(), circle_id: circle, kind: 'text', body: 'Finished the first book of the year on the train. Who wants it next?' }));
  await ok(a.db.from('post_likes').insert({ post_id: post })); await ok(m.db.from('post_likes').insert({ post_id: post }));
  await ok(m.db.from('comments').insert({ id: randomUUID(), post_id: post, body: 'So proud of you!' })); await ok(a.db.from('comments').insert({ id: randomUUID(), post_id: post, body: 'Two more and we celebrate.' }));
  const { data: goal } = await y.db.from('goals').select('id').eq('title', 'Five unassisted pull-ups').single();
  await ok(y.db.from('goal_shares').insert({ goal_id: goal!.id as string, circle_id: circle, level: 'full', title: 'Five unassisted pull-ups', percent: 60, detail: '3 of 5 pull-ups', milestone: 'Passed 50%' }));
  const ch = randomUUID();
  await ok(m.db.from('challenges').insert({ id: ch, circle_id: circle, title: 'Read together this month', description: '', unit: 'pages', group_target: 600, starts_on: day(-10), ends_on: day(19) }));
  for (const [p, v] of [[a, 120], [y, 85], [m, 140]] as const) { await ok(p.db.from('challenge_participants').insert({ challenge_id: ch })); await ok(p.db.from('challenge_entries').insert({ challenge_id: ch, local_date: day(-1), value: v })); }

  const p = await device(browser), b = await device(browser), c = await device(browser);
  const shot = async (page: Page, name: string, full = false) => { await page.waitForTimeout(500); await page.screenshot({ path: `${out}/${name}.png`, fullPage: full }); };
  const visit = async (page: Page, path: string, name: string) => { await page.goto(`.${path}`); await page.waitForTimeout(700); await shot(page, name); };
  const scroll = async (page: Page, y: number) => { await page.mouse.move(200, 500); await page.mouse.wheel(0, y); await page.waitForTimeout(300); };
  await Promise.all([useKey(p, a.key), useKey(b, y.key), useKey(c, m.key)]);
  await expect(text(p, 'Salah')).toBeVisible(); await expect(text(b, 'Salah')).toBeVisible(); await expect(text(c, 'Salah')).toBeVisible();
  const id = (await a.db.from('goals').select('id, title')).data!;
  const of = (t: string) => `/goal/${id.find(g => g.title === t)!.id as string}`;
  await Promise.all([
    (async () => {
      await shot(p, 'today'); await scroll(p, 620); await shot(p, 'today-2'); await scroll(p, 700); await shot(p, 'today-3');
      await visit(p, '/goals', 'goals'); await tab(p, 'Big picture'); await shot(p, 'goals-plan');
      await visit(p, of('Go to the gym'), 'goal-habit'); await scroll(p, 600); await shot(p, 'goal-habit-2');
      await visit(p, of('Annual savings'), 'goal-outcome'); await visit(p, `${of('Go to the gym').replace('/goal/', '/goal/share?id=')}`, 'share');
      await visit(p, '/insights', 'insights'); await scroll(p, 620); await shot(p, 'insights-2');
      await visit(p, '/journey', 'journey'); await visit(p, '/me', 'me'); await visit(p, '/goal/new', 'goal-new');
    })(),
    (async () => {
      await b.goto('./settings/appearance'); await b.getByRole('radio', { name: 'Dark', exact: true }).click(); await visit(b, '/today', 'dark-today');
      await visit(b, `/circle/${circle}`, 'dark-circle'); await visit(b, `/post/${post}`, 'dark-post'); await visit(b, '/faith', 'dark-faith'); await visit(b, '/insights', 'dark-insights'); await visit(b, '/quran/67', 'dark-reader');
      await visit(b, `/circle/manage?id=${circle}`, 'dark-manage'); await visit(b, '/settings/appearance', 'appearance');
    })(),
    (async () => {
      await visit(c, '/circles', 'circles'); await visit(c, `/circle/${circle}`, 'circle'); await tab(c, 'Shared goals'); await shot(c, 'circle-shared'); await tab(c, 'Challenges'); await shot(c, 'circle-challenges');
      await visit(c, '/faith', 'faith'); await scroll(c, 500); await shot(c, 'faith-2'); await visit(c, '/quran', 'quran'); await scroll(c, 900); await shot(c, 'quran-2');
      await visit(c, '/quran/quest', 'quest-0'); await button(c, 'Begin').click(); await shot(c, 'quest-1'); await button(c, 'I have read this').click(); await shot(c, 'quest-2'); await button(c, 'Continue').click(); await shot(c, 'quest-3');
      await visit(c, '/settings/privacy', 'privacy'); await visit(c, '/settings/faith', 'settings-faith'); await visit(c, '/settings/categories', 'settings-categories'); await visit(c, '/settings/avatar', 'settings-avatar'); await visit(c, '/settings/sources', 'sources'); await visit(c, '/settings/today', 'settings-today'); await visit(c, '/circle/join', 'join'); await field(c, 'Invitation code').fill('X'); await visit(c, '/routines', 'routines'); await visit(c, '/settings/profile', 'profile');
    })(),
  ]);
});
