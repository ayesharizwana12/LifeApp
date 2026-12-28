import { addDays, daysBetween, isDay, today, weekday, weekStart } from '@/domain/dates';
import { consistency, dayResult, describeRecurrence, isDue, outcome, streak, weekResult, wouldLoop } from '@/domain/tracking';
import { shareOf } from '@/domain/sharing';
import { entry, f, goal, rev } from './build';

// 2026-03-02 is a Monday.
describe('dates', () => {
  test('weeks start on Monday and arithmetic crosses months and leap days', () => {
    expect(weekday('2026-03-02')).toBe(1);
    expect(weekStart('2026-03-08')).toBe('2026-03-02');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(isDay('2026-02-30')).toBe(false);
  });
  test('daylight saving changes neither skip nor repeat a day', () => {
    // Toronto: clocks go forward on 2026-03-08 and back on 2026-11-01.
    expect(today(new Date('2026-03-08T04:59:00Z'), 'America/Toronto')).toBe('2026-03-07');
    expect(today(new Date('2026-03-08T05:01:00Z'), 'America/Toronto')).toBe('2026-03-08');
    expect(today(new Date('2026-03-09T03:59:00Z'), 'America/Toronto')).toBe('2026-03-08');
    expect(today(new Date('2026-11-02T04:59:00Z'), 'America/Toronto')).toBe('2026-11-01');
    expect(daysBetween('2026-03-07', '2026-03-09')).toBe(2);
  });
  test('the same moment is a different day in another timezone', () => {
    const t = new Date('2026-05-01T20:00:00Z');
    expect(today(t, 'America/Toronto')).toBe('2026-05-01');
    expect(today(t, 'Asia/Karachi')).toBe('2026-05-02');
  });
});

describe('recurrence', () => {
  test.each([
    [{ type: 'daily' }, '2026-03-04', true], [{ type: 'daily' }, '2026-03-01', false],
    [{ type: 'weekdays', days: [1, 3] }, '2026-03-04', true], [{ type: 'weekdays', days: [1, 3] }, '2026-03-05', false],
    [{ type: 'every_n_days', n: 3 }, '2026-03-05', true], [{ type: 'every_n_days', n: 3 }, '2026-03-06', false],
    [{ type: 'monthly', day: 31 }, '2026-04-30', true], [{ type: 'monthly', day: 31 }, '2026-03-30', false],
    [{ type: 'once', date: '2026-03-09' }, '2026-03-09', true], [{ type: 'none' }, '2026-03-09', false],
  ] as const)('%j on %s → %s', (r, d, expected) => expect(isDue(r as never, d, '2026-03-02')).toBe(expected));
  test('is described in plain words', () => {
    expect(describeRecurrence({ type: 'weekdays', days: [5, 1, 2, 4, 3] })).toBe('Weekdays');
    expect(describeRecurrence({ type: 'per_week', times: 4 })).toBe('4 times a week');
  });
});

describe('weekly frequency', () => {
  const g = f(goal(), [rev('2026-03-02', { type: 'per_week', times: 4 })], ['2026-03-04', '2026-03-05', '2026-03-06', '2026-03-07'].map(d => entry(d)));
  test('Wednesday to Saturday meets a four-times goal, whatever happened on Monday', () => {
    expect(weekResult(g, '2026-03-08')).toMatchObject({ done: 4, target: 4, met: true });
    expect(streak(g, '2026-03-08')).toEqual({ current: 1, best: 1, unit: 'week' });
    expect(consistency(g, '2026-03-02', '2026-03-08', '2026-03-08').percent).toBe(100);
  });
  test('the new week does not break the streak while it is still running', () => {
    expect(streak(g, '2026-03-10').current).toBe(1);
    expect(streak(g, '2026-03-16').current).toBe(0);
    expect(streak(g, '2026-03-16').best).toBe(1);
  });
  test('excused days lower the bar', () => {
    const sick = f(goal(), [rev('2026-03-02', { type: 'per_week', times: 4 })], [...['2026-03-02', '2026-03-03'].map(d => entry(d)), ...['2026-03-04', '2026-03-05', '2026-03-06', '2026-03-07', '2026-03-08'].map(d => entry(d, { status: 'excused', value: 0 }))]);
    expect(weekResult(sick, '2026-03-08')).toMatchObject({ target: 2, met: true });
  });
});

describe('daily streaks', () => {
  const r = [rev('2026-03-02', { type: 'daily' })];
  test('an unfinished today neither adds nor breaks', () => {
    const g = f(goal(), r, [entry('2026-03-02'), entry('2026-03-03')]);
    expect(streak(g, '2026-03-04').current).toBe(2);
    expect(streak(g, '2026-03-05').current).toBe(0);
  });
  test('excused days and days off are skipped over', () => {
    const g = f(goal(), r, [entry('2026-03-02'), entry('2026-03-03', { status: 'excused', value: 0 }), entry('2026-03-04')]);
    expect(streak(g, '2026-03-04').current).toBe(2);
    const wk = f(goal(), [rev('2026-03-02', { type: 'weekdays', days: [1, 2, 3, 4, 5] })], ['2026-03-05', '2026-03-06', '2026-03-09'].map(d => entry(d)));
    expect(streak(wk, '2026-03-09').current).toBe(3);
  });
  test('excused days leave the denominator', () => {
    const g = f(goal(), r, [entry('2026-03-02'), entry('2026-03-03', { status: 'excused', value: 0 })]);
    expect(consistency(g, '2026-03-02', '2026-03-05', '2026-03-05')).toEqual({ done: 1, expected: 2, excused: 1, percent: 50 });
  });
});

describe('changing a target', () => {
  test('keeps earlier days as they were', () => {
    const g = f(goal({ tracking: 'count' }), [rev('2026-03-02', { type: 'daily' }, { target: 10 }), rev('2026-03-04', { type: 'daily' }, { target: 20 })], ['2026-03-02', '2026-03-03', '2026-03-04'].map(d => entry(d, { value: 10 })));
    expect(['2026-03-02', '2026-03-03', '2026-03-04'].map(d => dayResult(g, d).state)).toEqual(['done', 'done', 'partial']);
    expect(streak(g, '2026-03-04').best).toBe(2);
  });
  test('several logs in a day add up', () => {
    const g = f(goal({ tracking: 'count' }), [rev('2026-03-02', { type: 'daily' }, { target: 0.3 })], [entry('2026-03-02', { value: 0.1 }), entry('2026-03-02', { value: 0.2 })]);
    expect(dayResult(g, '2026-03-02')).toEqual({ state: 'done', value: 0.3, target: 0.3 });
  });
});

describe('outcomes', () => {
  const r = [rev('2026-03-02', { type: 'none' }, { target: 5, unit: 'pull-ups' })];
  test('training does not count as achieving: only measurements move the result', () => {
    expect(outcome(f(goal({ kind: 'outcome', tracking: 'measure' }), r), '2026-03-20')).toMatchObject({ value: 0, percent: 0, reached: false });
    const g = f(goal({ kind: 'outcome', tracking: 'measure' }), r, [entry('2026-03-03', { value: 1 }), entry('2026-03-10', { value: 3 }), entry('2026-03-12', { value: 2 })]);
    expect(outcome(g, '2026-03-20')).toMatchObject({ value: 2, percent: 40, reached: false });
  });
  test('savings accumulate, and a goal can count downwards', () => {
    const save = f(goal({ kind: 'outcome', tracking: 'amount' }), [rev('2026-01-01', { type: 'none' }, { target: 13780, unit: 'CAD' })], Array.from({ length: 52 }, (_, i) => entry(addDays('2026-01-01', i * 7), { value: 265 })));
    expect(outcome(save, '2026-12-31')).toMatchObject({ value: 13780, percent: 100, reached: true });
    const run = f(goal({ kind: 'outcome', tracking: 'measure' }), [rev('2026-01-01', { type: 'none' }, { start_value: 40, target: 30 })], [entry('2026-02-01', { value: 35 })]);
    expect(outcome(run, '2026-02-02')).toMatchObject({ percent: 50, reached: false });
  });
  test('99.9% is never rounded up to done', () => {
    const g = f(goal({ kind: 'outcome', tracking: 'count' }), [rev('2026-01-01', { type: 'none' }, { target: 1000 })], [entry('2026-01-02', { value: 999 })]);
    expect(outcome(g, '2026-01-02').percent).toBe(99);
  });
});

test('a goal cannot be placed inside itself', () => {
  const goals = [{ id: 'a', parent_id: null }, { id: 'b', parent_id: 'a' }, { id: 'c', parent_id: 'b' }];
  expect(wouldLoop(goals, 'a', 'c')).toBe(true);
  expect(wouldLoop(goals, 'c', 'a')).toBe(false);
});

test('what a circle sees never includes the amount unless the person chose full detail', () => {
  const g = f(goal({ kind: 'outcome', tracking: 'amount' }), [rev('2026-01-01', { type: 'none' }, { target: 13780, unit: 'CAD' })], [entry('2026-01-02', { value: 6890 })]);
  expect(shareOf(g, 'percent', 'Savings', '2026-01-03')).toMatchObject({ percent: 50, detail: null });
  expect(shareOf(g, 'milestone', 'Savings', '2026-01-03')).toMatchObject({ percent: null, detail: null, milestone: 'Passed 50%' });
  expect(shareOf(g, 'full', 'Savings', '2026-01-03').detail).toBe('6,890 of 13,780 CAD');
});
