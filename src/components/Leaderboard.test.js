import React, { act } from 'react';
import { useApp } from '../context/AppContext';
import { createScreen, plain } from '../testing/screen';
import { buildLeaderboardStats } from '../utils/leaderboardStats';
import Leaderboard from './Leaderboard';

jest.mock('../context/AppContext', () => ({ useApp: jest.fn() }));
jest.mock('./Avatar', () => () => <span aria-hidden="true" />);

let screen;
let context;
const now = new Date(2026, 9, 25, 12);
const users = { a: { id: 'a', name: 'Amir', totalMeters: 900000 }, b: { id: 'b', name: 'Bea', totalMeters: 1 }, c: { id: 'c', name: 'Cam', totalMeters: 5 } };
const row = (id, userId, extra = {}) => ({
  id, userId, meters: 2000, time: 480, date: new Date(2026, 9, 24, 10).toISOString(),
  verificationStatus: 'verified', machineType: 'concept2_pm5', sessionType: 'distance', ...extra,
});
const render = () => screen.render(<Leaderboard />);
const rows = () => screen.all('.rc-places button');
const fill = (entries, extra = {}) => {
  const stats = buildLeaderboardStats({ users, now, achievements: [], entries, ...extra });
  Object.assign(context, {
    entries, leaderboardStats: stats, getLeaderboard: stats.allTime, getWeeklyLeaderboard: stats.weekly, getStreakLeaderboard: stats.streaks,
    getAchievementsLeaderboard: stats.achievements, getDistanceRecords: stats.records,
  });
};

beforeEach(() => {
  jest.useFakeTimers('modern');
  jest.setSystemTime(now);
  screen = createScreen();
  context = {
    currentUser: { uid: 'a' }, users, selectedGroupId: null, getSelectedGroup: jest.fn(), leaderboardTab: 'alltime', challenges: [],
    getReactionCounts: () => ({}), hasUserReacted: () => false, toggleReaction: jest.fn(), setShowLogModal: jest.fn(),
    setShowUserProfileModal: jest.fn(), setShowCrewMap: jest.fn(), setLeaderboardTab: jest.fn(tab => { context.leaderboardTab = tab; }),
  };
  fill([row('a1', 'a'), row('b1', 'b'), row('b2', 'b', { machineType: 'hydrow', time: 400 })]);
  useApp.mockImplementation(() => context);
});
afterEach(() => { screen.remove(); jest.useRealTimers(); });

test('all time ranks counted rows, not stored counters, and opens the unchanged stored profile', () => {
  render();
  expect(rows().map(button => button.getAttribute('aria-label').replace(/\s/g, ' '))).toEqual([
    'View Bea profile, place 1, 4 km 2 rows, Landlubber', 'View Amir profile, place 2, 2 km 1 row, Landlubber', 'View Cam profile, No rows yet, Landlubber']);
  expect(screen.text('.rc-head p')).toBe('2 rowers, 6 km together');
  expect(plain(rows()[1])).toContain('Amir (you)');
  screen.click(rows()[1]);
  expect(context.setShowUserProfileModal).toHaveBeenCalledWith(users.a);
  expect(screen.text('.rc-fine')).toBe('Rows that are waiting for approval, not approved, or marked as a test don’t count.');
});

test('the bar above the list splits the whole distance by rower', () => {
  render();
  expect(screen.all('.rc-shares span').map(part => part.style.flexGrow)).toEqual(['4000', '2000']);
  expect(screen.find('.rc-shares').getAttribute('aria-hidden')).toBe('true');
});

test('search trims spaces and keeps a rower’s real place', () => {
  render();
  const input = screen.find('input[type="search"]');
  screen.type(input, '  AMIR ');
  expect(rows()).toHaveLength(1);
  expect(screen.text('.rc-place')).toBe('2');
  expect(screen.find('.rc-places li').value).toBe(2);
  expect(screen.text('[role="status"]')).toBe('1 of 3 members');
  screen.type(input, 'No match');
  expect(screen.text('.rc-empty')).toContain('No one by that name.');
  screen.click('Show everyone');
  expect(rows()).toHaveLength(3);
});

test('the chosen view is announced and the map is one tap away', () => {
  render();
  const pressed = () => screen.all('[aria-label="Crew view"] button').filter(button => button.getAttribute('aria-pressed') === 'true').map(plain);
  expect(pressed()).toEqual(['All time']);
  screen.click('This week');
  expect(context.setLeaderboardTab).toHaveBeenCalledWith('weekly');
  render();
  expect(pressed()).toEqual(['This week']);
  expect(screen.text('.rc-goal details')).toContain('Monday, Oct 19 to Sunday, Oct 25');
  screen.click('Open crew map');
  expect(context.setShowCrewMap).toHaveBeenCalledWith(true);
});

test('records compare one machine and kind of row at a time', () => {
  context.leaderboardTab = 'records';
  render();
  const select = screen.find('select');
  expect(plain(select.labels[0])).toContain('Machine and kind of row');
  expect(select.options).toHaveLength(2);
  expect(select.selectedOptions[0].textContent).toBe('Concept2 PM5, Distance row');
  expect(rows()).toHaveLength(2);
  screen.type(select, [...select.options].find(option => option.textContent.includes('Hydrow')).value);
  expect(rows()).toHaveLength(1);
  expect(plain(rows()[0])).toContain('Bea');
  expect(screen.text('.rc-place-value')).toContain('6:40.0');
  expect(screen.text('.rc-fine')).toContain('This isn’t an official race ranking');
  screen.click('5K');
  expect(screen.find('select')).toBeNull();
  expect(screen.text('.rc-empty')).toContain('No times to compare at this distance yet.');
});

test('a machine that a group has no record on falls back to one it has', () => {
  context.leaderboardTab = 'records';
  render();
  const select = screen.find('select');
  screen.type(select, [...select.options].find(option => option.textContent.includes('Hydrow')).value);
  Object.assign(context, { selectedGroupId: 'one', getSelectedGroup: () => ({ name: 'Morning crew', memberIds: ['a'] }), isGroupAdmin: () => false });
  fill([row('a1', 'a')], { memberIds: ['a'] });
  render();
  expect(screen.find('select').selectedOptions[0].textContent).toBe('Concept2 PM5, Distance row');
  expect(rows()).toHaveLength(1);
  expect(plain(rows()[0])).toContain('Amir');
  expect(screen.text('h2')).toBe('Morning crew');
});

test('empty views say what will be there instead of inventing activity', () => {
  fill([]);
  context.leaderboardTab = 'weekly';
  render();
  expect(screen.text('.rc-head p')).toBe('No rows yet. Someone has to be first.');
  expect(screen.text('.rc-roster-line')).toContain('The boat is at the dock.');
  act(() => { context.leaderboardTab = 'streak'; });
  render();
  expect(screen.text('.rc-empty')).toContain('Every streak starts with one row.');
  act(() => { context.leaderboardTab = 'achievements'; });
  render();
  expect(screen.text('.rc-empty')).toContain('No badges yet.');
});
