import React, { act } from 'react';
import { useApp } from '../context/AppContext';
import { createScreen, plain } from '../testing/screen';
import HomeTab from './HomeTab';

jest.mock('../context/AppContext', () => ({ useApp: jest.fn() }));

let screen;
let context;
const users = { me: { id: 'me', name: 'Alex Morgan', totalMeters: 900000, totalTime: 90000 }, sam: { id: 'sam', name: 'Sam Rivera' } };
const row = (id, extra = {}) => ({ id, userId: 'me', meters: 2000, date: new Date(2026, 9, 14, 9).toISOString(), ...extra });
const story = (id, userId, meters, extra = {}) => ({ id, type: 'row', userId, user: users[userId], meters, date: new Date(2026, 9, 14, 9).toISOString(), ...extra });
const render = (entries, extra = {}) => {
  context = {
    currentUser: { uid: 'me' }, userProfile: users.me, users, entries, isAdmin: false, totalMeters: 675000, getWeeklyLeaderboard: [],
    getActivityFeed: () => ({ items: [] }), getReactionCounts: () => ({}), hasUserReacted: () => false, getItemComments: () => [],
    toggleReaction: jest.fn(() => Promise.resolve()), setShowUserProfileModal: jest.fn(), setShowAdminPanel: jest.fn(), loadPendingReviews: jest.fn(),
    setShowLogModal: jest.fn(), setShowSessionHistory: jest.fn(), setActiveTab: jest.fn(), setLeaderboardTab: jest.fn(), setShowCrewMap: jest.fn(), ...extra,
  };
  useApp.mockReturnValue(context);
  screen.render(<HomeTab />);
};
const week = selector => plain(screen.find('.rc-your-week').querySelector(selector));

beforeEach(() => {
  jest.useFakeTimers('modern');
  jest.setSystemTime(new Date(2026, 9, 15, 12)); // a Thursday
  window.scrollTo = jest.fn();
  screen = createScreen();
});
afterEach(() => { screen.remove(); jest.useRealTimers(); });

test('your week counts eligible rows only and says how many of them have a time', () => {
  render([row('timed', { time: 510 }), row('untimed'), row('pending', { time: 1200, verificationStatus: 'pending_review' }), row('sam', { userId: 'sam', meters: 9000 }),
    row('test', { time: 3000, isTest: true }), row('future', { time: 3000, date: new Date(2026, 9, 16).toISOString() }), row('last week', { date: new Date(2026, 9, 11, 9).toISOString() })]);
  expect(week('.rc-week-sum')).toBe('4 km in 2 rows on 1 day');
  expect(week('.rc-week-time')).toBe('8:30 on the machine, from the 1 of 2 rows that have a time.');
  const days = [...screen.find('.rc-days').children].map(day => day.getAttribute('aria-label'));
  expect(days).toHaveLength(7);
  expect([days[0], days[2], days[3], days[4]]).toEqual(['Monday: 0 meters', 'Wednesday: 4,000 meters', 'Thursday: 0 meters, today', 'Friday: 0 meters, still to come']);
});

test('a week without a time is not a week without a row', () => {
  render([row('untimed')]);
  expect(week('.rc-week-time')).toBe('Add a time to a row to see your minutes here.');
  render([row('waiting', { verificationStatus: 'pending_review' })]);
  expect(week('.rc-week-sum')).toBe('0 m so far. Your next row moves the boat.');
  expect(screen.find('.rc-week-time')).toBeNull();
  expect(screen.all('.rc-days .has-row')).toHaveLength(0);
});

test('the shared journey comes first and does not mix with your own week', () => {
  render([row('mine')], { getWeeklyLeaderboard: [users.sam] });
  expect(screen.text('.rc-journey h2')).toBe('We’ve rowed 675 km. San Francisco is 325 km ahead.');
  expect(screen.find('.rc-journey').compareDocumentPosition(screen.find('.rc-your-week')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(week('.rc-week-sum')).toBe('2 km in 1 row on 1 day');
  expect(screen.text('.rc-journey-foot p')).toContain('Sam is in the boat this week.');
});

test('every way out of Home still goes where it says', () => {
  render([]);
  screen.click('Open the map');
  screen.click(screen.find('.rc-log'));
  screen.click('Your logbook');
  expect([context.setShowCrewMap, context.setShowLogModal, context.setShowSessionHistory].map(open => open.mock.calls)).toEqual([[[true]], [[true]], [[true]]]);
  screen.click('See the crew');
  expect(context.setLeaderboardTab).toHaveBeenCalledWith('weekly');
  screen.click('All activity');
  expect(context.setActiveTab.mock.calls).toEqual([['leaderboard'], ['feed']]);
});

test('the latest stories are sentences, with the badge under the row that earned it', () => {
  const badge = { id: 'badge', type: 'achievement', userId: 'sam', user: users.sam, achievement: { id: 'first_5k', name: '5K Club' }, date: new Date(2026, 9, 14, 9, 1).toISOString() };
  render([], { getActivityFeed: () => ({ items: [story('mine', 'me', 2000), badge, story('sams', 'sam', 5526)] }) });
  expect(screen.texts('.rc-latest .rc-story-line')).toEqual(['You rowed 2,000 m', 'Sam Rivera rowed 5,526 m']);
  expect(screen.texts('.rc-latest .rc-story-pace')).toEqual(['Earned 5K Club']);
  screen.click('Sam Rivera');
  expect(context.setShowUserProfileModal).toHaveBeenCalledWith(users.sam);
});

test('one tap cheers for exactly that row; your own row has no cheer button', async () => {
  let finish;
  render([], {
    getActivityFeed: () => ({ items: [story('mine', 'me', 2000), story('sams', 'sam', 5526)] }), getReactionCounts: id => id === 'sams' ? { '👏': 2 } : {},
    toggleReaction: jest.fn(() => new Promise(resolve => { finish = resolve; })),
  });
  expect(screen.all('.rc-kudos')).toHaveLength(1);
  const kudos = screen.button('👏 Kudos for Sam Rivera’s row, 2 so far');
  screen.click(kudos);
  expect(kudos.disabled).toBe(true);
  screen.click(kudos);
  expect(context.toggleReaction.mock.calls).toEqual([['sams', '👏']]);
  await act(async () => finish());
  expect(kudos.disabled).toBe(false);
});

test('rows that wait for approval are explained to their rower, and an admin can go and look', () => {
  const waiting = [row('mine', { verificationStatus: 'pending_review' }), row('sams', { userId: 'sam', verificationStatus: 'pending' })];
  render(waiting);
  expect(screen.text('.rc-notice')).toBe('1 row of yours is waiting for approval. It counts as soon as an admin says yes.');
  render(waiting.slice(1));
  expect(screen.find('.rc-notice')).toBeNull();
  render(waiting, { isAdmin: true });
  expect(screen.text('.rc-notice p')).toBe('2 rows are waiting for your approval. They count as soon as you say yes.');
  screen.click('Look at them');
  expect(context.setShowAdminPanel).toHaveBeenCalledWith(true);
  expect(context.loadPendingReviews).toHaveBeenCalledTimes(1);
});

test('the month shows the challenge, your throwdown and how many mission levels are done', () => {
  render([1, 2, 3].map(day => row(`day-${day}`, { date: new Date(2026, 9, day, 9).toISOString(), time: 600 })));
  const [challenge, missions] = screen.all('.rc-fold summary').map(plain);
  expect(challenge).toMatch(/^October: .*17 days left$/);
  expect(missions).toMatch(/^Your missions[1-9] of 9 levels done$/);
  expect(screen.texts('.rc-fold-body h4')[2]).toMatch(/^From November 1: /);
});
