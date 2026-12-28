/**
 * Calendar days are plain 'YYYY-MM-DD' strings and all arithmetic is done in UTC, so a day is always
 * one day long, including across daylight saving changes. Only `today` looks at a timezone.
 */
export type Day = string;

const MS = 86_400_000;
const pad = (n: number) => String(n).padStart(2, '0');
const toMs = (d: Day) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
const fromMs = (ms: number): Day => new Date(ms).toISOString().slice(0, 10);

export function isDay(s: string): s is Day {
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(toMs(s)) && fromMs(toMs(s)) === s;
}
export function deviceTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}
export function today(now: Date = new Date(), timeZone: string = deviceTimezone()): Day {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(now);
  const get = (t: string) => Number(parts.find(p => p.type === t)?.value);
  return `${get('year')}-${pad(get('month'))}-${pad(get('day'))}`;
}
export const addDays = (d: Day, n: number): Day => fromMs(toMs(d) + n * MS);
export const daysBetween = (a: Day, b: Day): number => Math.round((toMs(b) - toMs(a)) / MS);
/** 1 = Monday … 7 = Sunday */
export const weekday = (d: Day): number => ((new Date(toMs(d)).getUTCDay() + 6) % 7) + 1;
export const weekStart = (d: Day): Day => addDays(d, 1 - weekday(d));
export const monthStart = (d: Day): Day => `${d.slice(0, 8)}01`;
export function daysInMonth(d: Day): number {
  return new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7), 0)).getUTCDate();
}
export function range(from: Day, to: Day): Day[] {
  const out: Day[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}
export function format(d: Day, opts: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(undefined, { ...opts, timeZone: 'UTC' }).format(new Date(toMs(d)));
}
