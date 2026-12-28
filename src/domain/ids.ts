import { v5 } from 'uuid';
import type { Day } from './dates';

const NS = '6f0f7a52-3f0e-4a53-9f6c-6d8f0b2f4c11';
/** Same input, same id, on every device. This is what stops one tick made on two offline phones becoming two. */
export const checkId = (goalId: string, day: Day) => v5(`check:${goalId}:${day}`, NS);
export const excuseId = (goalId: string, day: Day) => v5(`excuse:${goalId}:${day}`, NS);
export const prayerId = (userId: string, day: Day, prayer: string) => v5(`prayer:${userId}:${day}:${prayer}`, NS);
export const preferencesId = (userId: string) => v5(`preferences:${userId}`, NS);
export const revisionId = (goalId: string, day: Day) => v5(`revision:${goalId}:${day}`, NS);
export const questId = (userId: string, day: Day, pathway: string, n: number) => v5(`quest:${userId}:${day}:${pathway}:${n}`, NS);
