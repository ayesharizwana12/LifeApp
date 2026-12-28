import { CalculationMethod, Coordinates, HighLatitudeRule, Madhab, PrayerTimes } from 'adhan';
import type { Day } from './dates';
import type { FivePrayer, MethodId, Preferences, PrayerLog, Worship } from './types';
import { PRAYERS } from './types';

export const worshipNames: Record<Worship, string> = {
  fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha', sunnah: 'Sunnah prayers', witr: 'Witr', tahajjud: 'Tahajjud',
  adhkar_morning: 'Morning adhkar', adhkar_evening: 'Evening adhkar',
};
export const methodNames: Record<MethodId, string> = {
  NorthAmerica: 'Islamic Society of North America', MuslimWorldLeague: 'Muslim World League', Egyptian: 'Egyptian General Authority of Survey',
  Karachi: 'University of Islamic Sciences, Karachi', UmmAlQura: 'Umm al-Qura, Makkah', Dubai: 'Dubai', MoonsightingCommittee: 'Moonsighting Committee',
  Kuwait: 'Kuwait', Qatar: 'Qatar', Singapore: 'Singapore', Turkey: 'Diyanet, Türkiye', Tehran: 'University of Tehran',
};
export const places = [
  ['Toronto', 43.6532, -79.3832, 'America/Toronto'], ['Montreal', 45.5019, -73.5674, 'America/Toronto'], ['Ottawa', 45.4215, -75.6972, 'America/Toronto'],
  ['Calgary', 51.0447, -114.0719, 'America/Edmonton'], ['Edmonton', 53.5461, -113.4938, 'America/Edmonton'], ['Vancouver', 49.2827, -123.1207, 'America/Vancouver'],
  ['Winnipeg', 49.8951, -97.1384, 'America/Winnipeg'], ['Halifax', 44.6488, -63.5752, 'America/Halifax'], ['New York', 40.7128, -74.006, 'America/New_York'],
  ['Chicago', 41.8781, -87.6298, 'America/Chicago'], ['Houston', 29.7604, -95.3698, 'America/Chicago'], ['Los Angeles', 34.0522, -118.2437, 'America/Los_Angeles'],
  ['London', 51.5074, -0.1278, 'Europe/London'], ['Karachi', 24.8607, 67.0011, 'Asia/Karachi'], ['Lahore', 31.5204, 74.3587, 'Asia/Karachi'],
  ['Islamabad', 33.6844, 73.0479, 'Asia/Karachi'], ['Delhi', 28.6139, 77.209, 'Asia/Kolkata'], ['Dhaka', 23.8103, 90.4125, 'Asia/Dhaka'],
  ['Dubai', 25.2048, 55.2708, 'Asia/Dubai'], ['Riyadh', 24.7136, 46.6753, 'Asia/Riyadh'], ['Makkah', 21.3891, 39.8579, 'Asia/Riyadh'], ['Madinah', 24.5247, 39.5692, 'Asia/Riyadh'],
  ['Istanbul', 41.0082, 28.9784, 'Europe/Istanbul'], ['Cairo', 30.0444, 31.2357, 'Africa/Cairo'], ['Kuala Lumpur', 3.139, 101.6869, 'Asia/Kuala_Lumpur'],
  ['Sydney', -33.8688, 151.2093, 'Australia/Sydney'],
].map(([name, lat, lng, timeZone]) => ({ name, lat, lng, timeZone }) as { name: string; lat: number; lng: number; timeZone: string });

export type Times = Record<FivePrayer, Date>;
export function prayerTimes(faith: Preferences['faith'], day: Day): Times | null {
  if (!faith.place) return null;
  const at = new Coordinates(faith.place.lat, faith.place.lng);
  const p = CalculationMethod[faith.method]();
  p.madhab = faith.asr === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  p.highLatitudeRule = HighLatitudeRule.recommended(at);
  p.adjustments = { ...p.adjustments, ...faith.adjust };
  // adhan reads the calendar day from local date parts, so noon local time names the day safely.
  const t = new PrayerTimes(at, new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), 12), p);
  const out = Object.fromEntries(PRAYERS.map(k => [k, t[k]])) as Times;
  return Object.values(out).some(d => Number.isNaN(d.getTime())) ? null : out;
}
export const clock = (d: Date, timeZone: string) => new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit', timeZone }).format(d);

export function nextPrayer(times: Times, now: Date): FivePrayer | null {
  return PRAYERS.find(p => times[p] > now) ?? null;
}
export type WorshipState = 'completed' | 'excused' | 'not_applicable' | 'pending' | 'not_logged';
/** "Pending" is a prayer whose time is still ahead or current; "not logged" says only that nothing was recorded. */
export function worshipState(log: PrayerLog | undefined, day: Day, today: Day): WorshipState {
  if (log && !log.deleted_at) return log.status;
  return day >= today ? 'pending' : 'not_logged';
}
