import { getSummaryYear, getYearSummary } from './yearSummary';

const now = new Date(2026, 11, 27, 9, 30);
const at = (month, day, hour = 9, year = 2026) => new Date(year, month - 1, day, hour).toISOString();
const users = { a: { name: 'Amir', unlockedAchievements: { first_row: at(1, 5), first_5k: at(6, 1, 9, 2025) } }, b: { name: 'Bea' }, c: { name: 'Cam' } };
const row = (id, userId, meters, date, extra = {}) => ({ id, userId, meters, date, verificationStatus: 'verified', ...extra });
const summarize = (entries, extra = {}) => getYearSummary({ entries, users, userId: 'a', now, ...extra });

test('December looks back at the year that is ending, and January still does', () => {
  expect([new Date(2026, 10, 30), new Date(2026, 11, 1), new Date(2027, 0, 1), new Date(2027, 10, 30)].map(getSummaryYear)).toEqual([2025, 2026, 2026, 2026]);
});

test('a year is made of rows that count, in that year only', () => {
  const entries = [
    row('before', 'a', 4000, at(12, 31, 23, 2025)), row('monday', 'a', 2000, at(3, 2)), row('tuesday', 'a', 3000, at(3, 3)), row('longest', 'a', 6000, at(12, 1)),
    row('waiting', 'a', 90000, at(3, 4), { verificationStatus: 'pending_review' }), row('rejected', 'a', 90000, at(3, 5), { verificationStatus: 'rejected' }),
    row('test', 'a', 90000, at(3, 6), { isTest: true }), row('longest', 'a', 6000, at(12, 1)), row('later today', 'a', 90000, at(12, 27, 20)),
    row('b', 'b', 20000, at(5, 5)), row('c', 'c', 1000, at(5, 5)), row('left', 'gone', 99000, at(5, 5)),
  ];
  const year = summarize(entries);
  expect(year).toMatchObject({
    year: 2026, hasData: true, totalMeters: 11000, sessionCount: 3, bridgeCrossings: 4, daysRowed: 3, bestStreak: 2,
    favoriteDay: 'Tuesday', favoriteDayCount: 2, bestMonth: 'December', bestMonthMeters: 6000, bestRow: 6000, place: 2, rowers: 3, rankImproved: true,
  });
  expect(year.bestRowDate).toEqual(new Date(2026, 11, 1, 9));
  expect([year.startRank.title, year.currentRank.title]).toEqual(['Landlubber', 'Oar Dipper']);
  expect(year.achievementsUnlocked.map(badge => badge.id)).toEqual(['first_row']);
});

test('a year without rows says so instead of inventing numbers', () => {
  expect(summarize([row('old', 'a', 5000, at(6, 1, 9, 2025))])).toMatchObject({ year: 2026, hasData: false, currentRank: { title: 'Deckhand' } });
  expect(summarize([], { userId: null })).toBeNull();
});
