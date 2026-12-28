import { addHabit, button, expect, signUp, synced, test, text, tick } from './app';
import surah1 from '../../src/content/quran/surah/001.json';

test('on an iPhone the first screen explains the Home Screen', async ({ page: p }, info) => {
  await p.goto('./');
  if (info.project.name === 'iphone') await expect(text(p, '2. Tap Add to Home Screen')).toBeVisible();
  else await expect(button(p, 'Join with a code')).toBeVisible();
});

test('it can be installed: manifest, icons and the page all load from where they say', async ({ page: p, request }) => {
  await p.goto('./');
  const manifest = await p.locator('link[rel=manifest]').evaluate((l: HTMLLinkElement) => l.href);
  const m = (await (await request.get(manifest)).json()) as { start_url: string; display: string; icons: { src: string }[] };
  expect(m.display).toBe('standalone');
  const touch = await p.locator('link[rel=apple-touch-icon]').evaluate((l: HTMLLinkElement) => l.href);
  for (const u of [m.start_url, touch, ...m.icons.map(i => i.src)]) expect((await request.get(new URL(u, manifest).href)).status()).toBe(200);
});

test('with no connection at all it opens, on any screen, and keeps what is written', async ({ page: p, context }) => {
  await signUp(p, 'Idris');
  await addHabit(p, 'Morning walk');
  await synced(p);
  await p.evaluate(async () => { await navigator.serviceWorker.ready; });
  // Everything is refused, the website included, which is what a plane does.
  await context.setOffline(true);
  await p.reload();
  await tick(p, 'Morning walk').click();
  await expect(tick(p, 'Morning walk')).toBeChecked();
  await p.goto('./quran/quest');
  await button(p, 'Begin').click();
  await expect(p.getByText(surah1.arabic[1]!)).toBeVisible();
  await p.goto('./today');
  await expect(tick(p, 'Morning walk')).toBeChecked();
  await context.setOffline(false);
  await p.evaluate(() => window.dispatchEvent(new Event('online')));
  await synced(p);
});
