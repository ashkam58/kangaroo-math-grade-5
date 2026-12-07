// The all-rounds-done bonus: once per day, when every playable round of
// today's mission is finished.

import { get, today, update } from '../core/store';
import { award } from '../core/progress';
import { XP } from '../core/scoring';
import { missionFor } from './mission';

export function maybeDayBonus(): boolean {
  const d = today();
  if (get().dayBonus.includes(d)) return false;
  const m = missionFor(d);
  if (!m.allDone || !m.rounds.length) return false;
  update((s) => { s.dayBonus.push(d); });
  award(XP.dayDone, 3);
  return true;
}
