import { ACHIEVEMENTS } from '../constants/achievements';
import { getUserRank } from '../constants/ranks';
import { getCountedRows } from './crewFeed';
import { getBestRowStreak, getRowDay } from './rowingGoals';

const GOLDEN_GATE_METERS = 2737;
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const sum = rows => rows.reduce((total, row) => total + Number(row.meters), 0);
const most = counts => counts.indexOf(Math.max(...counts));
const asDate = value => value?.toDate ? value.toDate() : new Date(value);

// In December the summary is about the year that is ending; from January on it is still that one, until the next December.
export const getSummaryYear = (now = new Date()) => now.getMonth() === 11 ? now.getFullYear() : now.getFullYear() - 1;

// One member's year, from rows that count: the same rule as every other total in the app.
export function getYearSummary({ entries, users, userId, now = new Date(), year = getSummaryYear(now) }) {
  if (!userId) return null;
  const start = new Date(year, 0, 1);
  const end = new Date(year + 1, 0, 1);
  const counted = getCountedRows({ entries, users, now }).map(row => ({ ...row, day: asDate(row.date) }));
  const own = counted.filter(row => row.userId === userId && row.day < end);
  const rows = own.filter(row => row.day >= start);
  const total = sum(own);
  const base = { year, hasData: rows.length > 0, currentRank: getUserRank(total) };
  if (!rows.length) return base;

  const totalMeters = sum(rows);
  const perDay = Array(7).fill(0);
  const perMonth = Array(12).fill(0);
  rows.forEach(row => { perDay[row.day.getDay()] += 1; perMonth[row.day.getMonth()] += Number(row.meters); });
  const best = rows.reduce((longest, row) => Number(row.meters) > Number(longest.meters) ? row : longest);
  const startRank = getUserRank(total - totalMeters);
  const totals = new Map();
  counted.filter(row => row.day < end).forEach(row => totals.set(row.userId, (totals.get(row.userId) || 0) + Number(row.meters)));

  return {
    ...base, totalMeters, sessionCount: rows.length,
    bridgeCrossings: Math.floor(totalMeters / GOLDEN_GATE_METERS),
    daysRowed: new Set(rows.map(getRowDay)).size, bestStreak: getBestRowStreak(rows),
    favoriteDay: DAYS[most(perDay)], favoriteDayCount: Math.max(...perDay),
    bestMonth: new Date(year, most(perMonth), 1).toLocaleDateString('en-US', { month: 'long' }), bestMonthMeters: Math.max(...perMonth),
    bestRow: Number(best.meters), bestRowDate: best.day,
    startRank, rankImproved: startRank.title !== base.currentRank.title,
    achievementsUnlocked: Object.entries(users[userId]?.unlockedAchievements || {})
      .filter(([, date]) => { const day = asDate(date); return day >= start && day < end; })
      .map(([id]) => ACHIEVEMENTS.find(badge => badge.id === id)).filter(Boolean),
    // Everyone who has rowed, by all their meters up to the end of the year.
    place: 1 + [...totals.values()].filter(meters => meters > total).length, rowers: totals.size,
  };
}
