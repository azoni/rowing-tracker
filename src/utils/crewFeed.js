import { CREW_STOPS } from '../constants/crewJourney';
import { getCrewWeek } from './crewPulse';
import { getEligibleEntries } from './rowingGoals';

const asDate = value => value?.toDate ? value.toDate() : new Date(value);
const WAITING = ['pending', 'pending_review'];

// Weeks start on Monday in the viewer's own time zone, like the crew's weekly goal.
const getWeekKey = value => {
  const date = asDate(value);
  return Number.isFinite(date.getTime()) ? getCrewWeek(date).start.toDateString() : 'unknown';
};

export const getWeekLabel = (value, now = new Date()) => {
  const date = asDate(value);
  if (!Number.isFinite(date.getTime())) return 'Date unknown';
  const { start, end } = getCrewWeek(date);
  const thisWeek = getCrewWeek(now).start;
  const lastWeek = new Date(thisWeek);
  lastWeek.setDate(lastWeek.getDate() - 7);
  if (start.getTime() === thisWeek.getTime()) return 'This week';
  if (start.getTime() === lastWeek.getTime()) return 'Last week';
  const sunday = new Date(end);
  sunday.setDate(sunday.getDate() - 1);
  const format = (day, withYear) => day.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(withYear ? { year: 'numeric' } : {}) });
  return `${format(start, start.getFullYear() !== sunday.getFullYear())} to ${format(sunday, sunday.getFullYear() !== now.getFullYear())}`;
};

// Counted rows by people in the crew, each once and oldest first: the same rows the journey total is made of.
export const getCountedRows = ({ entries = [], users = {}, memberIds = null, now = new Date() }) => {
  const members = memberIds === null ? null : new Set(memberIds);
  const seen = new Set();
  return getEligibleEntries(entries, now).filter(row => {
    if (!row.id || seen.has(row.id) || !Object.prototype.hasOwnProperty.call(users, row.userId) || !users[row.userId]
      || (members && !members.has(row.userId))) return false;
    seen.add(row.id);
    return true;
  }).sort((a, b) => asDate(a.date) - asDate(b.date) || String(a.id).localeCompare(String(b.id)));
};

export const getWeekTotals = options => {
  const weeks = new Map();
  getCountedRows(options).forEach(row => {
    const key = getWeekKey(row.date);
    const week = weeks.get(key) || { meters: 0, rows: 0, rowers: new Set() };
    week.meters += Number(row.meters);
    week.rows += 1;
    week.rowers.add(row.userId);
    weeks.set(key, week);
  });
  return weeks;
};

// Every port the shared boat has reached, told as the story of the row that took it there.
export const getPortArrivals = options => {
  const arrivals = [];
  let total = 0;
  let index = 1;
  getCountedRows(options).forEach(row => {
    total += Number(row.meters);
    while (index < CREW_STOPS.length && total >= CREW_STOPS[index].meters) {
      const stop = CREW_STOPS[index];
      // A moment after the row itself, so the arrival is listed above it.
      const sortDate = new Date(asDate(row.date).getTime() + 1);
      arrivals.push({
        id: `port-${stop.id}`, type: 'port', userId: row.userId, user: { ...options.users[row.userId], id: row.userId },
        stop, next: CREW_STOPS[index + 1] || null, date: sortDate.toISOString(), sortDate,
      });
      index += 1;
    }
  });
  return arrivals;
};

export const getWaitingRows = (entries = [], userId = null) => entries.filter(entry =>
  !entry.isTest && WAITING.includes(entry.verificationStatus) && (userId === null || entry.userId === userId));

const WINS = new Set(['achievement', 'rank', 'distance_record', 'throwdown_completed']);

// One block per week. A badge, rank or record belongs to the row that earned it: the closest one that person rowed
// that day. If the crew has already reacted to it or commented on it by itself, it keeps its own place.
export const groupFeedByWeek = (items, hasResponses = () => false) => {
  const weeks = new Map();
  items.forEach(item => {
    const key = getWeekKey(item.date);
    if (!weeks.has(key)) weeks.set(key, { key, date: item.date, items: [] });
    weeks.get(key).items.push(item);
  });
  return [...weeks.values()].map(week => {
    const wins = new Map();
    const stories = week.items.filter(item => {
      if (!WINS.has(item.type) || hasResponses(item.id)) return true;
      const day = asDate(item.date).toDateString();
      const gap = row => Math.abs(asDate(row.date) - asDate(item.date));
      const row = week.items.filter(other => other.type === 'row' && other.userId === item.userId && asDate(other.date).toDateString() === day)
        .sort((a, b) => gap(a) - gap(b))[0];
      if (!row) return true;
      wins.set(row.id, [...(wins.get(row.id) || []), item]);
      return false;
    });
    return { ...week, items: stories.map(item => ({ item, wins: wins.get(item.id) || [] })) };
  });
};
