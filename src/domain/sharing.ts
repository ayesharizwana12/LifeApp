import type { Day } from './dates';
import { consistency, dayResult, outcome, streak, weekResult, type GoalFacts } from './tracking';
import { addDays } from './dates';

export type ShareLevel = 'full' | 'percent' | 'milestone';
export interface SharedProgress { level: ShareLevel; title: string; percent: number | null; detail: string | null; milestone: string | null }

const num = (n: number) => new Intl.NumberFormat().format(n);
/** The only place that turns private progress into something a circle can see. */
export function shareOf(f: GoalFacts, level: ShareLevel, title: string, today: Day): SharedProgress {
  const st = streak(f, today);
  const isOutcome = f.goal.kind === 'outcome';
  const o = outcome(f, today);
  const c = consistency(f, addDays(today, -29), today, today);
  const w = weekResult(f, today);
  const percent = isOutcome ? o.percent : f.goal.kind === 'task' ? (f.goal.achieved_on ? 100 : 0) : c.percent;
  const milestone = f.goal.achieved_on || (isOutcome && o.reached) ? 'Reached the goal'
    : isOutcome ? ([75, 50, 25].find(m => o.percent >= m) ? `Passed ${[75, 50, 25].find(m => o.percent >= m)}%` : 'Getting started')
    : st.best >= 2 ? `Best run: ${st.best} ${st.unit}s` : 'Getting started';
  const detail = isOutcome ? `${num(o.value)} of ${num(o.target)}${o.unit ? ` ${o.unit}` : ''}`
    : w ? `${w.done} of ${w.target} this week`
    : dayResult(f, today).state === 'done' ? 'Done today' : c.expected ? `${c.done} of ${c.expected} in the last 30 days` : 'Just started';
  return { level, title, percent: level === 'milestone' ? null : percent, detail: level === 'full' ? detail : null, milestone };
}
