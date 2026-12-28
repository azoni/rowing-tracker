import React from 'react';
import confetti from 'canvas-confetti';
import { useApp } from '../context/AppContext';
import { MILESTONES } from '../constants';
import { createScreen } from '../testing/screen';
import MilestoneCelebration from './MilestoneCelebration';

jest.mock('../context/AppContext', () => ({ useApp: jest.fn() }));
jest.mock('canvas-confetti', () => jest.fn());

let screen;
const setRecentMilestone = jest.fn();
const users = Object.fromEntries(['Alex', 'Sam', 'Ana', 'Kim'].map(name => [name, { id: name, name, photoURL: 'photo.jpg' }]));
const row = (id, userId, meters, day) => ({ id, userId, meters, date: new Date(2026, 8, day, 9).toISOString() });
const entries = [row('a', 'Alex', 750000, 1), row('b', 'Sam', 120000, 3), row('c', 'Ana', 90000, 10), row('d', 'Kim', 20000, 12), row('e', 'Alex', 25000, 15)];
const render = (milestone, totalMeters) => {
  useApp.mockReturnValue({ recentMilestone: milestone, setRecentMilestone, entries, users, totalMeters });
  screen.render(<MilestoneCelebration />);
};

beforeEach(() => { jest.clearAllMocks(); screen = createScreen(); });
afterEach(() => screen.remove());

test('a new port is named, with the rowers who brought the boat there and where it goes next', () => {
  render(MILESTONES.find(milestone => milestone.meters === 1000000), 1005000);
  expect(screen.text('h2')).toBe('We reached San Francisco.');
  expect(screen.text('h3')).toBe('The last 250 km took 12 days');
  expect(screen.texts('.rc-reached-list li')).toEqual(['Sam120 km1 row', 'Ana90 km1 row', 'Kim20 km1 row']);
  expect(screen.text('.rc-reached-next')).toBe('Next: Los Angeles, 495 km to go.');
  expect(confetti).toHaveBeenCalledTimes(1);
  expect(confetti).toHaveBeenCalledWith(expect.objectContaining({ disableForReducedMotion: true }));
});

test('a mark without a port is a distance, not a place', () => {
  render(MILESTONES.find(milestone => milestone.meters === 750000), 760000);
  expect(screen.text('h2')).toBe('We rowed 750 km.');
});

test('it stays until someone closes it', () => {
  jest.useFakeTimers('modern');
  render(MILESTONES.find(milestone => milestone.meters === 1000000), 1005000);
  jest.advanceTimersByTime(600000);
  expect(setRecentMilestone).not.toHaveBeenCalled();
  jest.useRealTimers();
  screen.click('Keep rowing');
  expect(setRecentMilestone).toHaveBeenCalledWith(null);
});
