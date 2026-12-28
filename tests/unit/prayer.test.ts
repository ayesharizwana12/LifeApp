import { defaultPreferences } from '@/domain/defaults';
import { clock, methodNames, nextPrayer, places, prayerTimes, worshipState } from '@/domain/prayer';
import { PRAYERS, type MethodId } from '@/domain/types';

const faith = { ...defaultPreferences.faith, place: places.find(p => p.name === 'Toronto')! };
test('times are in order for every place and method, all year', () => {
  for (const place of places) for (const method of Object.keys(methodNames) as MethodId[]) for (const day of ['2026-01-15', '2026-03-08', '2026-06-21', '2026-11-01']) {
    const t = prayerTimes({ ...faith, place, method }, day)!;
    const ms = PRAYERS.map(p => t[p].getTime());
    expect([place.name, method, day, ms.every((m, i) => i === 0 || m > ms[i - 1]!)]).toEqual([place.name, method, day, true]);
  }
});
test('Toronto midday stays near 12:20 standard and 13:20 daylight time', () => {
  expect(clock(prayerTimes(faith, '2026-01-05')!.dhuhr, 'America/Toronto')).toMatch(/^12:2\d/);
  expect(clock(prayerTimes(faith, '2026-04-10')!.dhuhr, 'America/Toronto')).toMatch(/^1:(19|20)/);
});
test('manual adjustments and the later Asr are applied', () => {
  const base = prayerTimes(faith, '2026-05-05')!;
  expect(prayerTimes({ ...faith, adjust: { fajr: 5 } }, '2026-05-05')!.fajr.getTime() - base.fajr.getTime()).toBe(5 * 60_000);
  expect(prayerTimes({ ...faith, asr: 'hanafi' }, '2026-05-05')!.asr > base.asr).toBe(true);
  expect(nextPrayer(base, base.dhuhr)).toBe('asr');
  expect(prayerTimes({ ...faith, place: null }, '2026-05-05')).toBeNull();
});
test('an unrecorded prayer is "not logged", never "missed"', () => {
  expect(worshipState(undefined, '2026-05-04', '2026-05-05')).toBe('not_logged');
  expect(worshipState(undefined, '2026-05-05', '2026-05-05')).toBe('pending');
});
