import { firstCode, person, sql } from '../backend/helpers';
import { addHabit, button, device, expect, field, join, nav, onboard, open, pastInstall, saveKey, signUp, startOnDevice, synced, tab, test, text, tick, useKey } from './app';

test('join, onboarding, first goal, complete, undo, and everything is there after a restart', async ({ page: p }) => {
  await open(p);
  await button(p, 'Join with a code').click();
  await field(p, 'Code').fill('ABC');
  await button(p, 'Join').click();
  await expect(text(p, 'A code has 10 letters and numbers')).toBeVisible();
  await field(p, 'Code').fill('ABCDE-FGHJK');
  await field(p, 'Name').fill('Aminah');
  await button(p, 'Join').click();
  await expect(text(p, /^That code does not work/)).toBeVisible();
  await field(p, 'Code').fill((await firstCode()).toLowerCase());
  await button(p, 'Join').click();
  await saveKey(p);
  await expect(text(p, 'Choose your world')).toBeVisible();
  await p.getByRole('radio', { name: /^Harvest/ }).click();
  await button(p, 'Continue').click();
  await expect(text(p, 'Make your avatar')).toBeVisible();
  await button(p, 'Continue').click();
  await field(p, 'Word of the year').fill('Steady');
  await button(p, 'Continue').click();
  await button(p, 'Continue').click();
  await p.getByRole('checkbox', { name: 'Go to the gym' }).click();
  await button(p, 'Continue').click();
  await button(p, 'Open my day').click();
  await expect(tick(p, 'Go to the gym')).toBeVisible();
  await addHabit(p, 'Walk after dinner');
  await tick(p, 'Walk after dinner').click();
  await expect(tick(p, 'Walk after dinner')).toBeChecked();
  await button(p, 'Undo').click();
  await expect(tick(p, 'Walk after dinner')).not.toBeChecked();
  await tick(p, 'Walk after dinner').click();
  await synced(p);
  await p.reload();
  await expect(tick(p, 'Walk after dinner')).toBeChecked();
  await expect(tick(p, 'Go to the gym')).not.toBeChecked();
  await nav(p, 'me');
  await expect(text(p, 'Steady')).toBeVisible();
});

test.describe(() => {
  // Safari's engine does not let a test cut off the server while the service worker runs. website.spec.ts tests the two together.
  test.use({ serviceWorkers: 'block' });
  test('tracking works offline, survives a restart offline, and reaches a second device', async ({ page: p, context, browser }) => {
    const key = await signUp(p, 'Bilal');
    await addHabit(p, 'Stretch');
    await synced(p);
    // The page itself has to stay loadable, so only the server is cut off.
    await context.route('**/127.0.0.1:54321/**', r => r.abort('internetdisconnected'));
    await tick(p, 'Stretch').click();
    await addHabit(p, 'Read at night');
    await expect(text(p, /^Offline\. \d+ changes saved on this phone\./)).toBeVisible();
    await p.reload();
    await expect(tick(p, 'Stretch')).toBeChecked();
    await expect(tick(p, 'Read at night')).toBeVisible();
    await context.unroute('**/127.0.0.1:54321/**');
    await p.evaluate(() => window.dispatchEvent(new Event('online')));
    await synced(p);
    const second = await device(browser);
    await useKey(second, key);
    await expect(tick(second, 'Stretch')).toBeChecked();
    await expect(tick(second, 'Read at night')).toBeVisible();
  });
});

test('a numeric goal and a result: log, correct, delete, progress', async ({ page: p }) => {
  await startOnDevice(p);
  await button(p, 'Add a goal, habit or task').click();
  await field(p, 'What do you want to do?').fill('Drink water');
  await p.getByRole('radio', { name: 'Count', exact: true }).click();
  await field(p, 'Daily target').fill('8');
  await field(p, 'Unit').fill('glasses');
  await button(p, 'Add goal').click();
  await button(p, 'More for Drink water').click();
  await p.getByRole('checkbox', { name: '+2', exact: true }).click();
  await expect(text(p, '2 of 8 glasses')).toBeVisible();
  await button(p, 'Open Drink water').click();
  await field(p, 'Amount in glasses').fill('3');
  await button(p, 'Add').click();
  await button(p, 'Correct this entry').click();
  await field(p, 'Amount').fill('8');
  await button(p, 'Save').click();
  await button(p, 'Back').click();
  await expect(tick(p, 'Drink water')).toBeChecked();

  await button(p, 'Add a goal, habit or task').click();
  await field(p, 'What do you want to do?').fill('Annual savings');
  await p.getByRole('radio', { name: 'A result to reach' }).click();
  await p.getByRole('radio', { name: 'Money added up' }).click();
  await field(p, 'Target').fill('13780');
  await field(p, 'Unit').fill('CAD');
  await button(p, 'Add goal').click();
  await nav(p, 'goals');
  await button(p, /^Annual savings/, false).click();
  await field(p, 'Amount in CAD').fill('6890');
  await button(p, 'Add').click();
  await expect(p.getByRole('heading', { name: '6,890 of 13,780 CAD' })).toBeVisible();
  await button(p, 'Back').click();
  await nav(p, 'journey');
  await expect(text(p, '50%')).toBeVisible();
});

test('a guest keeps everything when they join', async ({ page: p }) => {
  await startOnDevice(p);
  await addHabit(p, 'Call Nani');
  await tick(p, 'Call Nani').click();
  await nav(p, 'circles');
  await button(p, 'I have a code or a key').click();
  await join(p, 'Hana');
  await expect(tick(p, 'Call Nani')).toBeChecked();
  await synced(p);
});

test('sign out clears the phone, a wrong key fails, the right one brings everything back', async ({ page: p }) => {
  const key = await signUp(p, 'Dawud');
  await addHabit(p, 'Private thing');
  await synced(p);
  await nav(p, 'me');
  await button(p, /^Name, promise and key/, false).click();
  await button(p, 'Sign out').click();
  await button(p, 'Sign out').click();
  await pastInstall(p);
  await button(p, 'I have a key').click();
  const stored = await p.evaluate(async () => {
    const out: unknown[] = [];
    for (const { name } of await indexedDB.databases()) {
      const db = await new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open(name!); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error as Error); });
      for (const s of Array.from(db.objectStoreNames)) out.push(await new Promise(ok => { const r = db.transaction(s).objectStore(s).getAll(); r.onsuccess = () => ok(r.result); }));
      db.close();
    }
    return JSON.stringify(out) + JSON.stringify({ ...localStorage });
  });
  expect(stored).not.toContain('Private thing');
  expect(stored).not.toContain(key);
  await field(p, 'Your key').fill(key.slice(0, 7) + 'WRPNGWRPNGWRPN');
  await button(p, 'Open my account').click();
  await expect(text(p, /^That key does not work/)).toBeVisible();
  await field(p, 'Your key').fill(key.toLowerCase().replace(/-/g, ' '));
  await button(p, 'Open my account').click();
  await expect(tick(p, 'Private thing')).toBeVisible();
});

test('own areas, appearance, avatar, Today layout and routines are kept', async ({ page: p }) => {
  await startOnDevice(p);
  await addHabit(p, 'Skincare');
  await nav(p, 'me');
  await button(p, 'Areas of life').click();
  await button(p, 'Add an area').click();
  await field(p, 'Name').fill('Garden');
  await button(p, 'Save').click();
  await expect(button(p, 'Edit Garden')).toBeVisible();
  await button(p, 'Back').click();
  await button(p, /^Appearance/, false).click();
  await p.getByRole('radio', { name: 'Dark', exact: true }).click();
  await p.getByRole('radio', { name: /^Bloom/ }).click();
  await button(p, 'Back').click();
  await button(p, 'Avatar').last().click();
  await tab(p, 'Hair and covering');
  await p.getByRole('radio', { name: 'Hijab' }).click();
  await button(p, 'Save avatar').click();
  await button(p, 'Routines').click();
  await field(p, 'Name').fill('Slow evening');
  await p.getByRole('radio', { name: 'Evening' }).click();
  await button(p, 'Add routine').click();
  await p.getByRole('checkbox', { name: 'Skincare' }).filter({ visible: true }).last().click();
  await button(p, 'Back').click();
  await button(p, 'Arrange Today').click();
  await p.getByRole('switch', { name: 'Quran quest' }).click();
  await p.reload();
  await expect(p.getByRole('switch', { name: 'Quran quest' })).not.toBeChecked();
  await button(p, 'Back').click();
  await nav(p, 'today');
  await expect(text(p, 'Slow evening')).toBeVisible();
  await expect(p.getByText("Today's Quran quest")).toBeHidden();
  await nav(p, 'me');
  await expect(button(p, 'Appearance, Bloom')).toBeVisible();
});

test('a lost phone: a new key from the server owner opens the account and closes the old phone, which keeps its data', async ({ page: p, browser }) => {
  const name = `Maryam ${Date.now()}`;
  await signUp(p, name);
  await addHabit(p, 'Water the plants');
  await synced(p);
  const [{ key }] = await sql<{ key: string }>('select private.new_key_for($1) as key', [name]) as [{ key: string }];
  const second = await device(browser);
  await useKey(second, key);
  await expect(tick(second, 'Water the plants')).toBeVisible();

  // The old phone finds out when its hour-long pass runs out. Ending the pass here stands in for that hour.
  await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.includes('auth-token')) { const s = JSON.parse(localStorage[k] as string) as { expires_at: number }; s.expires_at = 1; localStorage[k] = JSON.stringify(s); } });
  await p.reload();
  await expect(tick(p, 'Water the plants')).toBeVisible();
  await expect(text(p, /^This phone was signed out of your account/)).toBeVisible();
  await nav(p, 'me');
  await button(p, /^Name, promise and key/, false).click();
  await field(p, 'Your key').fill(await otherKey());
  await button(p, 'Open my account').click();
  await expect(text(p, /^That key belongs to someone else/)).toBeVisible();
  await field(p, 'Your key').fill(key);
  await button(p, 'Open my account').click();
  await synced(p);
});
const otherKey = async () => (await person('Somebody')).key;

test('without a saved key the app keeps asking, and a new key replaces the old one', async ({ page: p, browser }) => {
  await open(p);
  await button(p, 'Join with a code').click();
  await field(p, 'Code').fill(await firstCode());
  await field(p, 'Name').fill('Zayd');
  await button(p, 'Join').click();
  const lost = (await p.getByTestId('key').textContent())!;
  await expect(p.getByText('Choose your world')).toBeAttached();
  // The app is closed before the key was written down.
  await p.reload();
  await onboard(p);
  await button(p, 'Save your key').click();
  await button(p, 'Make a key').click();
  const key = await saveKey(p);
  expect(key.slice(0, 6)).toBe(lost.slice(0, 6));
  await expect(button(p, 'Sign out')).toBeVisible();
  const second = await device(browser);
  await useKey(second, lost);
  await expect(text(second, /^That key does not work/)).toBeVisible();
  await field(second, 'Your key').fill(key);
  await button(second, 'Open my account').click();
  await expect(second.getByText('Nothing is planned yet')).toBeVisible();
});
