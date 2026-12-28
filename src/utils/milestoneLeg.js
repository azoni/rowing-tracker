import { MILESTONES } from '../constants/milestones';
import { getCountedRows } from './crewFeed';
import { plural } from './distance';
import { getRowDay } from './rowingGoals';

const inWords = days => days < 1 ? 'less than a day' : days < 14 ? plural(days, 'day') : days < 60 ? plural(Math.round(days / 7), 'week') : plural(Math.round(days / 30), 'month');

// The stretch of the journey that ends at this milestone: who rowed how much of it, and how long it took. A row that
// crosses a mark only counts here for the meters on this side of it, so everyone's share adds up to the whole stretch.
export function getMilestoneLeg({ entries, users, milestone, now = new Date() }) {
  const from = MILESTONES[MILESTONES.indexOf(milestone) - 1]?.meters || 0;
  const rowers = new Map();
  const days = [];
  let total = 0;
  for (const row of getCountedRows({ entries, users, now })) {
    const start = total;
    total += Number(row.meters);
    const share = Math.min(total, milestone.meters) - Math.max(start, from);
    if (share > 0) {
      const rower = rowers.get(row.userId) || { id: row.userId, user: users[row.userId], meters: 0, rows: 0 };
      rowers.set(row.userId, { ...rower, meters: rower.meters + share, rows: rower.rows + 1 });
      days.push(getRowDay(row));
    }
    if (total >= milestone.meters) break;
  }
  return {
    meters: milestone.meters - from,
    rowers: [...rowers.values()].sort((a, b) => b.meters - a.meters),
    duration: days.length ? inWords(Math.max(...days) - Math.min(...days)) : null,
  };
}
