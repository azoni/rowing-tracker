import { getCountedRows, getPortArrivals, getWaitingRows, getWeekLabel, getWeekTotals, groupFeedByWeek } from './crewFeed';

// A Sunday: this week started on Monday the 19th.
const now = new Date(2026, 9, 25, 18);
const users = { a: { name: 'Amir' }, b: { name: 'Bea' } };
const at = (day, hour = 9) => new Date(2026, 9, day, hour).toISOString();
const row = (id, userId, meters, day, extra = {}) => ({ id, userId, meters, date: at(day), type: 'row', ...extra });

test('weeks run from Monday to Sunday and say which year they are in when that is not obvious', () => {
  const label = (year, month, day, today = now) => getWeekLabel(new Date(year, month, day), today);
  expect([19, 25, 18, 12, 11, 5].map(day => label(2026, 9, day))).toEqual(['This week', 'This week', 'Last week', 'Last week', 'Oct 5 to Oct 11', 'Oct 5 to Oct 11']);
  const february = new Date(2027, 1, 10);
  expect(label(2026, 11, 30, february)).toBe('Dec 28, 2026 to Jan 3');
  expect(label(2026, 9, 7, february)).toBe('Oct 5 to Oct 11, 2026');
  expect(getWeekLabel('never', now)).toBe('Date unknown');
});

test('week totals count each saved row once and leave out rows that do not count', () => {
  const entries = [row('1', 'a', 2000, 24), row('1', 'a', 2000, 24), row('2', 'b', '3000', 19), row('3', 'a', 9000, 24, { verificationStatus: 'pending_review' }),
    row('4', 'a', 9000, 24, { isTest: true }), row('5', 'stranger', 9000, 24), row('future', 'a', 9000, 26), row('6', 'a', 500, 18)];
  const totals = getWeekTotals({ entries, users, now });
  const thisWeek = totals.get(new Date(2026, 9, 19).toDateString());
  expect([thisWeek.meters, thisWeek.rows, thisWeek.rowers.size]).toEqual([5000, 2, 2]);
  expect(totals.get(new Date(2026, 9, 12).toDateString()).meters).toBe(500);
  expect(getWeekTotals({ entries, users, memberIds: ['b'], now }).size).toBe(1);
  expect(getCountedRows({ entries, users, now }).map(entry => entry.id)).toEqual(['6', '2', '1']);
});

test('the boat reaches a port on the row that crosses it, never on a row that is still waiting', () => {
  const entries = [row('late', 'b', 700000, 20), row('first', 'a', 340000, 1), row('waiting', 'a', 50000, 2, { verificationStatus: 'pending' })];
  expect(getPortArrivals({ entries, users, now }).map(item => [item.id, item.userId, item.next.label])).toEqual([
    ['port-portland', 'b', 'San Francisco'], ['port-san-francisco', 'b', 'Los Angeles']]);
  entries[2].verificationStatus = 'verified';
  const [portland] = getPortArrivals({ entries, users, now });
  expect(portland).toMatchObject({ userId: 'a', type: 'port', user: { id: 'a', name: 'Amir' } });
  expect(new Date(portland.date) > new Date(at(2))).toBe(true);
  expect(getPortArrivals({ entries: [], users, now })).toEqual([]);
});

test('badges join the closest row of the same person and day, within one block per week', () => {
  const badge = { id: 'badge', type: 'achievement', userId: 'a', date: at(24, 10) };
  const items = [row('evening', 'a', 1, 24, { date: at(24, 20) }), badge, row('morning', 'a', 1, 24), row('other', 'b', 1, 24),
    { ...badge, id: 'no-row-that-day', date: at(23) }, { ...badge, id: 'older', date: at(18) }];
  const [thisWeek, lastWeek] = groupFeedByWeek(items);
  expect(thisWeek.items.map(({ item, wins }) => [item.id, wins.map(win => win.id)])).toEqual([['evening', []], ['morning', ['badge']], ['other', []], ['no-row-that-day', []]]);
  expect(lastWeek.items.map(({ item }) => item.id)).toEqual(['older']);
});

test('a badge that already has reactions keeps its own place, so nobody’s cheer disappears', () => {
  const items = [row('r', 'a', 1, 24), { id: 'badge', type: 'achievement', userId: 'a', date: at(24, 10) }];
  const [week] = groupFeedByWeek(items, id => id === 'badge');
  expect(week.items.map(({ item }) => item.id)).toEqual(['r', 'badge']);
});

test('waiting rows can be listed for everyone or for one member', () => {
  const entries = [row('1', 'a', 1, 1, { verificationStatus: 'pending' }), row('2', 'b', 1, 1, { verificationStatus: 'pending_review' }),
    row('3', 'a', 1, 1, { verificationStatus: 'pending_review', isTest: true }), row('4', 'a', 1, 1, { verificationStatus: 'verified' })];
  expect(getWaitingRows(entries).map(entry => entry.id)).toEqual(['1', '2']);
  expect(getWaitingRows(entries, 'a').map(entry => entry.id)).toEqual(['1']);
});
