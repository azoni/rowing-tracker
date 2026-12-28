import React from 'react';
import { useApp } from '../context/AppContext';
import { createScreen } from '../testing/screen';
import FrontPage from './FrontPage';

jest.mock('../context/AppContext', () => ({ useApp: jest.fn() }));

let screen;
let context;
const rower = (id, name, totalMeters, weeklyMeters = 0) => ({ id, name, totalMeters, weeklyMeters, photoURL: `/photos/${id}.jpg` });
const render = (extra = {}) => {
  const crew = [rower('a', 'Amir Khan', 9000, 5000), rower('b', 'Bea Lund', 4000, 1200), rower('c', 'Cam Diaz', 0)];
  context = { totalMeters: 675000, getLeaderboard: crew, getWeeklyLeaderboard: crew.slice(0, 2), setActiveTab: jest.fn(), handleSignIn: jest.fn(), ...extra };
  useApp.mockReturnValue(context);
  screen.render(<FrontPage />);
};
beforeEach(() => { window.scrollTo = jest.fn(); screen = createScreen(); });
afterEach(() => screen.remove());

test('a visitor learns what Row Crew is and how far the boat has come, without names or photos', () => {
  render();
  expect(screen.text('.rc-front-lead')).toContain('So far that’s 675 km. San Francisco is 325 km ahead.');
  expect(screen.text('.rc-front-week')).toContain('2 people, one boat');
  expect(screen.text('.rc-front-week')).toContain('This week 2 of them have rowed 6.2 km.');
  expect(screen.container.innerHTML).not.toMatch(/Amir|Bea|Cam |Khan|Lund|\/photos\//);
});

test('an empty crew is an invitation, not a row of zeros', () => {
  render({ totalMeters: 0, getLeaderboard: [], getWeeklyLeaderboard: [] });
  expect(screen.text('.rc-front-week')).toContain('One boat, waiting for its first rower');
  expect(screen.text('.rc-front-week')).toContain('No one has rowed yet this week.');
  expect(screen.text()).not.toMatch(/NaN|undefined/);
});

test('every button leads somewhere', () => {
  render();
  screen.buttons('Join the crew').forEach(button => screen.click(button));
  expect(context.handleSignIn).toHaveBeenCalledTimes(2);
  ['See what they’re up to', 'Meet the crew', 'Look at the badges'].forEach(name => screen.click(name));
  expect(context.setActiveTab.mock.calls).toEqual([['feed'], ['leaderboard'], ['more']]);
});
