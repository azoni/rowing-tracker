import { MILESTONES } from '../constants/milestones';
import { getMilestoneLeg } from './milestoneLeg';

const now = new Date(2026, 9, 25, 18);
const users = { a: { name: 'Amir' }, b: { name: 'Bea' } };
const row = (id, userId, meters, day, extra = {}) => ({ id, userId, meters, date: new Date(2026, 9, day, 9).toISOString(), ...extra });
const [first, second] = MILESTONES; // 5 km and 10 km

test('everyone’s share of a stretch adds up to exactly that stretch', () => {
  const entries = [row('3', 'b', 5000, 20), row('1', 'a', 4000, 1), row('2', 'a', 2000, 6), row('waiting', 'a', 9000, 2, { verificationStatus: 'pending' })];
  const leg = getMilestoneLeg({ entries, users, milestone: second, now });
  // Row 2 crosses the 5 km mark: 1,000 of its 2,000 m belong to this stretch. Row 3 goes past 10 km.
  expect(leg.rowers.map(({ id, user, meters, rows }) => [id, user.name, meters, rows])).toEqual([['b', 'Bea', 4000, 1], ['a', 'Amir', 1000, 1]]);
  expect(leg.meters).toBe(5000);
  expect(leg.duration).toBe('2 weeks');
  expect(getMilestoneLeg({ entries, users, milestone: first, now })).toMatchObject({ meters: 5000, duration: '5 days', rowers: [{ id: 'a', meters: 5000, rows: 2 }] });
});

test('one long row can cover a whole stretch by itself', () => {
  const leg = getMilestoneLeg({ entries: [row('1', 'b', 12000, 3), row('gone', 'x', 12000, 1)], users, milestone: second, now });
  expect(leg).toMatchObject({ duration: 'less than a day', rowers: [{ id: 'b', meters: 5000, rows: 1 }] });
  expect(getMilestoneLeg({ entries: [], users, milestone: first, now })).toMatchObject({ duration: null, rowers: [] });
});
