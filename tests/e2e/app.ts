import { expect, test as base, type Browser, type Locator, type Page } from '@playwright/test';
import { firstCode } from '../backend/helpers';

/** Fails a test on any uncaught error in the page. */
export const test = base.extend<{ watch: undefined }>({
  watch: [async ({ context }, use) => {
    const errors: string[] = [];
    context.on('weberror', e => errors.push(e.error().message));
    await use(undefined);
    expect(errors).toEqual([]);
  }, { auto: true }],
});
/** Screens below the current one stay mounted, so only what can be seen counts. */
export const button = (p: Page | Locator, name: string | RegExp, exact = true) => p.getByRole('button', { name, exact }).filter({ visible: true }).last();
export const field = (p: Page, label: string | RegExp) => p.getByLabel(label, { exact: true }).and(p.locator('input, textarea')).filter({ visible: true }).last();
export const text = (p: Page, t: string | RegExp) => p.getByText(t, { exact: typeof t === 'string' }).filter({ visible: true }).last();
export const tab = (p: Page, name: string) => p.getByRole('tab', { name, exact: true }).filter({ visible: true }).last().click();
export const nav = (p: Page, name: 'today' | 'goals' | 'circles' | 'journey' | 'me') => p.locator(`a[href$="/${name}"], [role=tab][href$="/${name}"]`).last().click();

/** An iPhone's browser first asks to be added to the Home Screen. */
export async function open(p: Page) {
  await p.goto('./');
  await pastInstall(p);
}
export async function pastInstall(p: Page) {
  const skip = button(p, 'Continue in the browser');
  await expect(skip.or(button(p, 'Try it on this phone only')).first()).toBeVisible();
  if (await skip.isVisible()) await skip.click();
}
export async function startOnDevice(p: Page) {
  await open(p);
  await button(p, 'Try it on this phone only').click();
  await onboard(p);
}
/** Joins, and gives back the key the person was shown. */
export async function join(p: Page, name: string, code?: string): Promise<string> {
  await button(p, 'Join with a code').click();
  await field(p, 'Code').fill(code ?? (await firstCode()));
  await field(p, 'Name').fill(name);
  await button(p, 'Join').click();
  return saveKey(p);
}
export async function saveKey(p: Page): Promise<string> {
  const key = (await p.getByTestId('key').textContent())!;
  await expect(button(p, 'Continue')).toBeDisabled();
  await p.getByRole('switch', { name: 'I saved my key outside this app' }).click();
  await button(p, 'Continue').click();
  await expect(p.getByTestId('key')).toBeHidden();
  return key;
}
export async function signUp(p: Page, name: string, code?: string): Promise<string> {
  await open(p);
  const key = await join(p, name, code);
  await onboard(p);
  return key;
}
export async function useKey(p: Page, key: string) {
  await open(p);
  await button(p, 'I have a key').click();
  await field(p, 'Your key').fill(key);
  await button(p, 'Open my account').click();
}
export async function onboard(p: Page) {
  await button(p, 'Skip the rest').click();
  await expect(p.getByText('Nothing is planned yet')).toBeVisible();
}
export async function addHabit(p: Page, title: string) {
  await button(p, 'Add a goal, habit or task').click();
  await field(p, 'What do you want to do?').fill(title);
  await button(p, 'Add goal').click();
  await expect(tick(p, title)).toBeVisible();
}
export const tick = (p: Page, title: string) => p.getByTestId(`tick-${title}`).filter({ visible: true }).last();
/** Waits until nothing is left to send. */
export async function synced(p: Page) {
  await nav(p, 'me');
  await expect(text(p, 'Everything is saved to your account')).toBeVisible();
  await nav(p, 'today');
  // A reload straight after this must happen on the new screen.
  await expect(p).toHaveURL(/\/today$/);
}
export async function device(browser: Browser) { return (await browser.newContext()).newPage(); }
export { expect };
