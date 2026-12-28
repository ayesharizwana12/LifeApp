import { expect, test as base, type Browser, type Locator, type Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { codeFor } from '../mail';

export const PASSWORD = 'correct-horse-battery';
export const newEmail = (name: string) => `${name.toLowerCase()}-${randomUUID()}@example.test`;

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
export const nav = (p: Page, name: 'today' | 'goals' | 'circles' | 'journey' | 'me') => p.locator(`a[href="/${name}"], [role=tab][href="/${name}"]`).last().click();

export async function startOnDevice(p: Page) {
  await p.goto('/');
  await button(p, 'Try it on this phone only').click();
  await onboard(p);
}
export async function signUp(p: Page, name: string): Promise<string> {
  const email = newEmail(name);
  await p.goto('/');
  await button(p, 'Create account').click();
  await fillSignUp(p, name, email);
  await onboard(p);
  return email;
}
export async function fillSignUp(p: Page, name: string, email: string) {
  await field(p, 'Name').fill(name);
  await field(p, 'Email').fill(email);
  await field(p, 'Password').fill(PASSWORD);
  await button(p, 'Create account').click();
  await field(p, 'Code from the email').fill(await codeFor(email, 'Your confirmation code'));
  await button(p, 'Confirm email').click();
}
export async function signIn(p: Page, email: string, password = PASSWORD) {
  await p.goto('/');
  await button(p, 'Sign in').click();
  await field(p, 'Email').fill(email);
  await field(p, 'Password').fill(password);
  await button(p, 'Sign in').click();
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
