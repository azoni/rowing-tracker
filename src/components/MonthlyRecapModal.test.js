import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { createScreen } from '../testing/screen';
import { getMonthlyProgram } from '../constants';
import MonthlyRecapModal from './MonthlyRecapModal';

jest.mock('../context/AppContext', () => ({ useApp: jest.fn() }));
jest.mock('../utils/shareCard', () => ({ shareCard: jest.fn() }));

let screen;
let context;
// One set of handlers for the whole test: turning a page draws the window again.
const actions = { setShowMonthlyRecap: jest.fn(), setMonthlyRecapMonth: jest.fn(), getMonthlyRecapStats: jest.fn(), showToast: jest.fn() };
const program = getMonthlyProgram(new Date(2026, 10, 1));
const next = getMonthlyProgram(new Date(2026, 11, 1));
const quiet = { hasData: false, monthName: 'November', year: 2026, nextMonthName: 'December', nextThrowdown: next.throwdown, nextChallenge: next.challenge };
const place = (userId, name, display) => ({ userId, user: { id: userId, name, photoURL: 'photo.jpg' }, value: 1, display });
const busy = {
  ...quiet, hasData: true, throwdown: program.throwdown, throwdownCurrent: 6, throwdownPct: 60, throwdownComplete: false,
  challenge: program.challenge, challengeLeaderboard: [place('sam', 'Sam Rivera', '2:01/500m'), place('ana', 'Ana Flores', '2:04/500m'), place('kim', 'Kim Lee', '2:06/500m')],
  userChallengeRank: 4, userChallengeScore: place('me', 'Alex', '2:09/500m'),
  totalMeters: 24500, sessionCount: 7, uniqueDaysRowed: 6, bestStreak: 2, bestSingleRow: 6200, avgMetersPerSession: 3500, comparison: null,
};

const Recap = ({ stats, month = null }) => {
  const [monthlyRecapSlide, setMonthlyRecapSlide] = useState(0);
  context = {
    ...actions, showMonthlyRecap: true, monthlyRecapSlide, setMonthlyRecapSlide, monthlyRecapCardRef: { current: null }, currentUser: { uid: 'me' },
    userProfile: { id: 'me', name: 'Alex' }, monthlyRecapMonth: month,
  };
  actions.getMonthlyRecapStats.mockReturnValue(stats);
  useApp.mockReturnValue(context);
  return <MonthlyRecapModal />;
};
const page = () => screen.texts('.rc-slide-page > :not(.rc-sr)').join(' ');

beforeEach(() => {
  jest.useFakeTimers('modern');
  jest.setSystemTime(new Date(2026, 11, 3, 9));
  jest.clearAllMocks();
  localStorage.clear();
  screen = createScreen();
});
afterEach(() => { screen.remove(); jest.useRealTimers(); });

test('it is about the month that just ended and won’t open again once it was closed', () => {
  screen.render(<Recap stats={quiet} />);
  expect(context.getMonthlyRecapStats).toHaveBeenCalledWith('me', 10, 2026);
  screen.key('Escape');
  expect(localStorage.getItem('monthlyRecap_seen_2026_10')).toBe('true');
  expect(context.setShowMonthlyRecap).toHaveBeenCalledWith(false);
});

test('an admin’s look at the running month does not use up anyone’s recap', () => {
  screen.render(<Recap stats={quiet} month={{ month: 11, year: 2026 }} />);
  expect(context.getMonthlyRecapStats).toHaveBeenCalledWith('me', 11, 2026);
  screen.key('Escape');
  expect(localStorage).toHaveLength(0);
  expect(context.setMonthlyRecapMonth).toHaveBeenCalledWith(null);
});

test('a month with rows shows how you and the crew did, and what comes next', () => {
  screen.render(<Recap stats={busy} />);
  screen.click('Next');
  expect(page()).toContain('Your November throwdown got to 60%: 6 of 10 days.');
  screen.click('Next');
  expect(screen.texts('.rc-slide-list.has-people li')).toEqual(['Sam Rivera2:01/500m', 'Ana Flores2:04/500m', 'Kim Lee2:06/500m']);
  expect(page()).toContain('You came fourth with 2:09/500m.');
  screen.click('Next');
  expect(page()).toContain('You rowed 24.5 km.');
  screen.click('Next');
  expect(page()).toContain('You had no rows in October, so there’s nothing to compare yet.');
  screen.click('Next');
  expect(page()).toContain(next.throwdown.label);
  screen.click('Next');
  expect(screen.buttons('Share your month')).toHaveLength(1);
});

test('less than the month before is said plainly, with both numbers', () => {
  screen.render(<Recap stats={{ ...busy, comparison: { prevMonthName: 'October', metersDelta: -5500, metersDeltaPct: -18, sessionsDelta: 0, sessionsDeltaPct: 0, prevMeters: 30000, prevSessions: 7 } }} />);
  [1, 2, 3, 4].forEach(() => screen.click('Next'));
  expect(page()).toContain('5.5 km less than in October.');
  expect(screen.texts('.rc-slide-list li')).toEqual(['Distance18% lessFrom 30 km to 24.5 km', 'RowsThe sameFrom 7 to 7']);
});

test('a month without rows stays friendly and short', () => {
  screen.render(<Recap stats={quiet} />);
  screen.click('Next');
  expect(page()).toContain('You took a break in November. The boat kept your seat.');
  screen.click('Next');
  expect(page()).toContain('Next up: December');
  expect(screen.buttons('Share your month')).toHaveLength(0);
  screen.click('Done');
  expect(context.setShowMonthlyRecap).toHaveBeenCalledWith(false);
});
