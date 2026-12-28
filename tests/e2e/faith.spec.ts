import { button, expect, field, startOnDevice, tab, test, text } from './app';
import surah1 from '../../src/content/quran/surah/001.json';

test('Salah: log, undo, excused day, earlier day, prayer times for a city', async ({ page: p }) => {
  await startOnDevice(p);
  await p.getByTestId('prayer-fajr').click();
  await expect(p.getByTestId('prayer-fajr')).toBeChecked();
  await p.reload();
  await expect(p.getByTestId('prayer-fajr')).toBeChecked();
  await button(p, 'Set a city to see prayer times').click();
  await field(p, 'Find a city').fill('tor');
  await p.getByRole('radio', { name: 'Toronto' }).click();
  await expect(text(p, 'Times are calculated for Toronto.')).toBeVisible();
  await p.getByRole('checkbox', { name: 'Witr' }).click();
  await button(p, 'Back').click();
  await button(p, 'Open').first().click();
  await expect(p.getByRole('checkbox', { name: 'Witr, Not logged yet' })).toBeVisible();
  await button(p, 'Mark this day as excused').click();
  await expect(p.getByRole('checkbox', { name: 'Isha, Excused' })).toBeVisible();
  await button(p, 'Undo').click();
  await expect(p.getByRole('checkbox', { name: 'Fajr, Completed' })).toBeVisible();
  await button(p, 'Previous day').click();
  await expect(p.getByRole('checkbox', { name: 'Isha, Nothing recorded' })).toBeVisible();
  await p.getByRole('checkbox', { name: 'Isha, Nothing recorded' }).click();
  await expect(p.getByRole('checkbox', { name: 'Isha, Completed' })).toBeVisible();
});

test('Quran quest: exact text, resume after a restart, finish, and the next passage follows', async ({ page: p }) => {
  await startOnDevice(p);
  await button(p, /^Begin, about/, false).click();
  await button(p, 'Begin').click();
  await expect(p.getByText(surah1.arabic[1]!)).toBeVisible();
  await button(p, 'I have read this').click();
  await expect(p.getByText(surah1.translation[1]!)).toBeVisible();
  await p.reload();
  await expect(text(p, 'Understand')).toBeVisible();
  await button(p, 'Continue').click();
  await expect(button(p, 'Continue')).toBeDisabled();
  for (const group of await p.getByRole('radiogroup').filter({ visible: true }).all()) await group.getByRole('radio').first().click();
  await button(p, 'Continue').click();
  await field(p, 'Reflection').fill('Gratitude first');
  await button(p, 'Finish').click();
  await expect(p.getByText("You finished today's reading")).toBeVisible();
  await button(p, 'Back to my day').click();
  await expect(p.getByText("Today's Quran quest")).toBeVisible();
  await p.reload();
  await expect(button(p, 'Read it again')).toBeVisible();
  await button(p, 'Open Quran').click();
  await expect(p.getByText(/of 6,236/)).toBeVisible();
  await tab(p, 'Saved');
  await expect(text(p, 'Gratitude first')).toBeVisible();
  await tab(p, 'Learn');
  await expect(p.getByText('Not available yet')).toBeVisible();
});

test('reader: find a surah, right to left, bookmark kept', async ({ page: p }) => {
  await startOnDevice(p);
  await button(p, 'Open Quran').click();
  await tab(p, 'Read');
  await field(p, 'Find a surah').fill('mulk');
  await button(p, /^Surah 67/, false).click();
  await expect(p.locator('[lang=ar]').first()).toHaveCSS('direction', 'rtl');
  await button(p, 'Bookmark ayah 1').click();
  await p.goto('./quran');
  await tab(p, 'Saved');
  await button(p, 'Al-Mulk, ayah 1').click();
  await expect(button(p, 'Remove bookmark from ayah 1')).toBeVisible();
});
