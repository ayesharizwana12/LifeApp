import { addHabit, button, device, expect, field, nav, signUp, synced, tab, test, text, tick } from './app';

test('two siblings: circle, code, shared achievement, like, comment, challenge, and private things stay private', async ({ page: a, browser }) => {
  test.setTimeout(150_000);
  const b = await device(browser), z = await device(browser);
  await signUp(a, 'Aisha');
  await addHabit(a, 'Weekly swim');
  await addHabit(a, 'Therapy homework');
  await tick(a, 'Weekly swim').click();
  await tick(a, 'Therapy homework').click();
  await synced(a);

  await nav(a, 'circles');
  await button(a, 'Create a circle').click();
  await field(a, 'Name').fill('The siblings');
  await button(a, 'Create circle').click();
  await button(a, 'Make an invitation code').click();
  const code = (await a.getByTestId('invite-code').textContent())!;

  // Yusuf joins from the welcome screen. A stranger who got hold of the same code can only knock.
  await Promise.all([signUp(b, 'Yusuf', code.toLowerCase()), signUp(z, 'Not family', code)]);
  for (const p of [b, z]) {
    await nav(p, 'circles');
    await expect(text(p, 'Waiting to be let in')).toBeVisible();
    await expect(p.getByText('The siblings')).toHaveCount(0);
  }
  await expect(button(a, 'Accept Yusuf')).toBeVisible({ timeout: 25_000 });
  await button(a, 'Decline Not family').click();
  await button(a, 'Accept Yusuf').click();
  await button(b, /^The siblings/, false).click({ timeout: 25_000 });
  await expect(b.getByText('2 people')).toBeVisible();

  // Someone who is already in can use a code too, and a wrong one says so.
  await nav(z, 'circles');
  await button(z, 'Join with a code').click();
  await field(z, 'Invitation code').fill('WRONG-CODE');
  await button(z, 'Join').click();
  await expect(z.getByText(/That code does not work/)).toBeVisible();

  await a.goto('./today');
  await button(a, 'Open Weekly swim').click();
  await button(a, 'Share with a circle').click();
  await a.getByRole('radio', { name: 'Full progress' }).click();
  await field(a, 'Message for the feed (optional)').fill('First week back in the pool');
  await button(a, 'Keep sharing progress').click();
  await expect(button(a, 'Stop sharing')).toBeVisible();
  await button(a, 'Post to the feed').click();
  await expect(text(a, 'First week back in the pool')).toBeVisible();

  // Arrives without a refresh.
  await expect(text(b, 'First week back in the pool')).toBeVisible();
  await button(b, 'Like, 0 likes').click();
  await expect(button(b, 'Unlike, 1 like')).toBeVisible();
  await button(b, 'Comments, 0').click();
  await field(b, 'Add a comment').fill('So proud of you');
  await button(b, 'Send').click();
  await expect(text(b, 'So proud of you')).toBeVisible();
  await expect(button(a, 'Like, 1 like')).toBeVisible();
  await button(a, 'Comments, 1').click();
  await expect(text(a, 'So proud of you')).toBeVisible();
  await button(a, 'Back').click();

  await button(b, 'Back').click();
  await tab(b, 'Shared goals');
  await expect(text(b, 'Aisha: Weekly swim')).toBeVisible();
  await expect(b.getByText('Therapy homework')).toHaveCount(0);

  await tab(b, 'Challenges');
  await button(b, 'Start a challenge').click();
  await field(b, 'Name').fill('Read together');
  await field(b, 'What are you counting?').fill('pages');
  await field(b, 'Target for the whole group').fill('100');
  await button(b, 'Start challenge').click();
  await field(b, 'Amount in pages').fill('30');
  await button(b, 'Add').click();
  await expect(text(b, 'Together 30 of 100 pages. You added 30.')).toBeVisible();
  await tab(a, 'Challenges');
  await button(a, 'Take part').click();
  await field(a, 'Amount in pages').fill('20');
  await button(a, 'Add').click();
  await expect(text(a, 'Together 50 of 100 pages. You added 20.')).toBeVisible();

  // Someone outside the circle opens its address directly.
  const address = a.url();
  await z.goto(address);
  await expect(text(z, 'You are not in this circle')).toBeVisible();
  await expect(z.getByText('Weekly swim')).toHaveCount(0);

  // Sharing stops the moment it is switched off.
  await nav(a, 'me').catch(() => a.goto('./me'));
  await button(a, 'Privacy and your data').click();
  await button(a, 'Stop sharing Weekly swim').click();
  await expect(a.getByText(/No goals are shared/)).toBeVisible();
  await b.reload();
  await tab(b, 'Shared goals');
  await expect(text(b, 'Nobody shares a goal here yet')).toBeVisible();
});
