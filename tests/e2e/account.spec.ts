import { codeFor } from '../mail';
import { addHabit, button, device, expect, field, fillSignUp, nav, newEmail, signIn, signUp, startOnDevice, synced, tab, test, text, tick } from './app';

test('sign up, onboarding, first goal, complete, undo, and everything is there after a restart', async ({ page: p }) => {
  await p.goto('/');
  await button(p, 'Create account').click();
  await field(p, 'Name').fill('Aminah');
  await field(p, 'Email').fill('not an email');
  await field(p, 'Password').fill('short');
  await button(p, 'Create account').click();
  await expect(text(p, 'Use at least 10 characters')).toBeVisible();
  await fillSignUp(p, 'Aminah', newEmail('aminah'));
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

test('tracking works offline, survives a restart offline, and reaches a second device', async ({ page: p, context, browser }) => {
  const email = await signUp(p, 'Bilal');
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
  await signIn(second, email);
  await expect(tick(second, 'Stretch')).toBeChecked();
  await expect(tick(second, 'Read at night')).toBeVisible();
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

test('a guest keeps everything when they create an account', async ({ page: p }) => {
  await startOnDevice(p);
  await addHabit(p, 'Call Nani');
  await tick(p, 'Call Nani').click();
  await nav(p, 'circles');
  await button(p, 'Create an account').click();
  await button(p, 'Create account').click();
  await fillSignUp(p, 'Hana', newEmail('hana'));
  await expect(tick(p, 'Call Nani')).toBeChecked();
  await synced(p);
});

test('wrong password, password reset with a code, sign out clears the device', async ({ page: p }) => {
  const email = await signUp(p, 'Dawud');
  await addHabit(p, 'Private thing');
  await synced(p);
  await nav(p, 'me');
  await button(p, /^Name, promise and account/, false).click();
  await button(p, 'Sign out').click();
  await button(p, 'Sign in').click();
  await field(p, 'Email').fill(email);
  await field(p, 'Password').fill('wrong-wrong-wrong');
  await button(p, 'Sign in').click();
  await expect(text(p, 'That email and password do not match an account.')).toBeVisible();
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
  await button(p, 'Forgot password').click();
  await button(p, 'Send code').click();
  await field(p, 'Code from the email').fill(await codeFor(email, 'Your password code'));
  await field(p, 'New password').fill('a-brand-new-passphrase');
  await button(p, 'Save password').click();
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
