import React from 'react';
import { useApp } from '../context/AppContext';
import { createScreen, plain } from '../testing/screen';
import { buildLeaderboardStats } from '../utils/leaderboardStats';
import CrewWeek from './CrewWeek';

jest.mock('../context/AppContext', () => ({ useApp: jest.fn() }));
jest.mock('./Avatar', () => () => <span aria-hidden="true">avatar</span>);

let screen;
let context;
const now = new Date(2026, 9, 15, 12); // a Thursday; the week began on the 12th
const users = Object.fromEntries([['me', 'Alex'], ['b', 'Bea'], ['c', 'Cam'], ['d', 'Dee'], ['e', 'Eli']].map(([id, name]) => [id, { id, name }]));
const row = (id, userId, meters, day, extra = {}) => ({ id, userId, meters, time: 600, date: new Date(2026, 9, day, 9).toISOString(), verificationStatus: 'verified', ...extra });
const render = (entries, extra = {}) => {
  const stats = buildLeaderboardStats({ users, entries, now, achievements: [] });
  context = {
    currentUser: { uid: 'me' }, users, entries, selectedGroupId: null, getSelectedGroup: jest.fn(), getWeeklyLeaderboard: stats.weekly, getLeaderboard: stats.allTime,
    getReactionCounts: () => ({}), hasUserReacted: () => false, toggleReaction: jest.fn(), setShowUserProfileModal: jest.fn(), setShowLogModal: jest.fn(), handleSignIn: jest.fn(), ...extra,
  };
  useApp.mockReturnValue(context);
  screen.render(<CrewWeek />);
};
const seats = () => screen.all('.rc-shell li:not(.is-free)').map(seat => [plain(seat.querySelector('.rc-shell-name')), plain(seat.querySelector('.rc-shell-distance'))]);

beforeEach(() => { jest.useFakeTimers('modern'); jest.setSystemTime(now); screen = createScreen(); });
afterEach(() => { screen.remove(); jest.useRealTimers(); });

test('everyone who rowed this week sits in the boat, the furthest first, each with an oar as long as their distance', () => {
  render([row('1', 'b', 2000, 13), row('2', 'me', 5000, 14), row('3', 'b', 1000, 14), row('old', 'c', 9000, 11)]);
  expect(seats()).toEqual([['You', '5 km in 1 row'], ['Bea', '3 km in 2 rows']]);
  expect(screen.all('.rc-shell li').map(seat => seat.style.getPropertyValue('--pull'))).toEqual(['1', '0.6']);
  expect(screen.text('.rc-roster-line')).toBe('Two rowers, so it’s a double. Two more make it a quad.');
  screen.click('View Bea profile, 3 km in 2 rows this week');
  expect(context.setShowUserProfileModal).toHaveBeenCalledWith(users.b);
});

test('the others wait on the dock with the last day they rowed, or the row that still has to be approved', () => {
  render([row('1', 'me', 2000, 13), row('2', 'c', 9000, 3), row('3', 'b', 4000, 10), row('4', 'b', 3000, 14, { verificationStatus: 'pending_review' })]);
  expect(screen.text('.rc-dock .rc-section-head p')).toBe('2 rowers not out yet this week');
  expect(screen.texts('.rc-dock-name')).toEqual(['Bea1 row waiting for approval', 'CamLast rowed Oct 3']);
  expect(screen.texts('.rc-dock-total')).toEqual(['4 kmin all', '9 kmin all']);
  const newcomers = screen.find('.rc-newcomers');
  expect(newcomers.open).toBe(false);
  expect(plain(newcomers.querySelector('summary'))).toBe('2 members haven’t logged a first row yet');
  expect([...newcomers.querySelectorAll('button')].map(button => plain(button).replace('avatar', ''))).toEqual(['Dee', 'Eli']);
});

test('a member who has not rowed yet sees their own free seat, and a visitor is invited to take one', () => {
  render([row('1', 'b', 2000, 13)]);
  expect(screen.text('.is-free')).toContain('Your seat is free this week.');
  screen.click('Log a row');
  expect(context.setShowLogModal).toHaveBeenCalledWith(true);
  render([row('1', 'b', 2000, 13)], { currentUser: null });
  expect(screen.text('.is-free')).toContain('This seat could be yours.');
  screen.click('Join the crew');
  expect(context.handleSignIn).toHaveBeenCalledTimes(1);
  render([row('1', 'me', 2000, 13)]);
  expect(screen.find('.is-free')).toBeNull();
});

test('a week without rows leaves the boat at the dock', () => {
  render([row('1', 'b', 2000, 1)]);
  expect(seats()).toEqual([]);
  expect(screen.text('.rc-roster-line')).toBe('The boat is at the dock. The first row this week gets it moving.');
});
