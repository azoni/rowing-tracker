import React, { act } from 'react';
import { useApp } from '../context/AppContext';
import { createScreen } from '../testing/screen';
import { CrewGoal, CrewSpotlight, useCrewPulse } from './CrewPulse';

jest.mock('../context/AppContext', () => ({ useApp: jest.fn() }));
jest.mock('./Avatar', () => () => <span aria-hidden="true">avatar</span>);

let screen;
let context;
const now = new Date(2026, 9, 15, 12); // a Thursday
const row = (id, userId, meters = 1000, day = 14) => ({ id, userId, meters, date: new Date(2026, 9, day, 12).toISOString() });
const Pulse = () => { const pulse = useCrewPulse(); return <><CrewGoal pulse={pulse} /><CrewSpotlight rows={pulse.rows} /></>; };
const render = () => screen.render(<Pulse />);
const spotlight = () => screen.text('.rc-spotlight .rc-story-line');

beforeEach(() => {
  jest.useFakeTimers('modern');
  jest.setSystemTime(now);
  screen = createScreen();
  context = {
    entries: [row('actual-row-a', 'a'), row('actual-row-b', 'b', 2000), row('my-row', 'me', 3000)],
    users: { a: { name: 'Amir' }, b: { name: 'Bea' }, me: { name: 'Me' } },
    currentUser: { uid: 'me' }, selectedGroupId: null, getSelectedGroup: jest.fn(),
    getReactionCounts: jest.fn(() => ({})), hasUserReacted: jest.fn(() => false),
    toggleReaction: jest.fn().mockResolvedValue(undefined), setShowUserProfileModal: jest.fn(),
  };
  useApp.mockImplementation(() => context);
});
afterEach(() => { screen.remove(); jest.useRealTimers(); });

test('kudos need a deliberate click, go to the actual row, and can be undone on that same row', async () => {
  render();
  expect(context.toggleReaction).not.toHaveBeenCalled();
  expect(screen.text('.rc-spotlight')).toContain('Nobody has cheered this row yet.');
  await screen.clickAndWait('Give kudos to Amir’s row');
  expect(context.toggleReaction).toHaveBeenCalledWith('actual-row-a', '👏');
  context.hasUserReacted.mockImplementation(id => id === 'actual-row-a');
  context.getReactionCounts.mockImplementation(id => id === 'actual-row-a' ? { '👏': 1 } : {});
  render();
  const undo = screen.button('Remove kudos from Amir’s row');
  expect(undo.getAttribute('aria-pressed')).toBe('true');
  expect(spotlight()).toBe('Amir rowed 1,000 m');
  await screen.clickAndWait(undo);
  expect(context.toggleReaction.mock.calls).toEqual([['actual-row-a', '👏'], ['actual-row-a', '👏']]);
});

test('repeated taps wait for the first one to be saved, then the next teammate’s row can be shown', async () => {
  let finish;
  context.toggleReaction.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
  render();
  const kudos = screen.button(/^Give kudos/);
  screen.click(kudos);
  screen.click(kudos);
  expect(context.toggleReaction).toHaveBeenCalledTimes(1);
  expect([kudos.disabled, screen.button('Next row').disabled]).toEqual([true, true]);
  await act(async () => finish());
  screen.click('Next row');
  expect(spotlight()).toBe('Bea rowed 2,000 m');
});

test('visitors can read the goal, and are not offered a reaction they can’t send', () => {
  context.currentUser = null;
  render();
  expect(screen.text('.rc-goal h3')).toBe('6 km of 5 km this week');
  expect(screen.find('.rc-spotlight')).toBeNull();
});

test('a reached goal stays the same goal, and an empty week invents nothing', () => {
  render();
  expect(screen.text('.rc-goal')).toContain('Goal reached together, plus 1 km extra. You rowed 3 km of it.');
  const goal = screen.find('[role="progressbar"]');
  expect([goal.getAttribute('aria-valuemax'), goal.getAttribute('aria-valuenow'), goal.getAttribute('aria-valuetext').replace(/\s/g, ' ')]).toEqual(['5000', '5000', '6 km of 5 km']);
  expect(screen.text('.rc-goal details')).toContain('the crew starts with a shared 5 km goal. This week runs from Monday, Oct 12 to Sunday, Oct 18');
  context.entries = [];
  render();
  expect(screen.text('.rc-goal')).toContain('0 m of 5 km this week');
  expect(screen.text('.rc-goal')).toContain('A fresh week.');
  expect(screen.find('.rc-spotlight')).toBeNull();
});

test('what is left says when the week ends', () => {
  context.entries = [row('one', 'a', 1200)];
  render();
  expect(screen.text('.rc-goal')).toContain('3.8 km to go by Sunday.');
  jest.setSystemTime(new Date(2026, 9, 18, 8));
  render();
  expect(screen.text('.rc-goal')).toContain('3.8 km to go today.');
});

test('a group that is still loading never shows people or rows from the whole crew', () => {
  context.selectedGroupId = 'still-loading';
  render();
  expect(screen.find('.rc-spotlight')).toBeNull();
  expect(screen.text('.rc-goal h3')).toBe('0 m of 5 km this week');
  expect(screen.text()).not.toMatch(/Amir|Bea/);
});
