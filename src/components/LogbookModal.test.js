import React from 'react';
import { useApp } from '../context/AppContext';
import { createScreen } from '../testing/screen';
import LogbookModal from './LogbookModal';

jest.mock('../context/AppContext', () => ({ useApp: jest.fn() }));

let screen;
let context;
const row = (id, meters, extra = {}) => ({ id, meters, date: new Date(new Date().getFullYear(), 0, 5, 9).toISOString(), ...extra });
const render = (rows, extra = {}) => {
  context = { showSessionHistory: true, setShowSessionHistory: jest.fn(), currentUser: { uid: 'me' }, getUserSessionHistory: () => rows, handleDeleteEntry: jest.fn(), deletingEntryId: null, ...extra };
  useApp.mockReturnValue(context);
  screen.render(<LogbookModal />);
};

beforeEach(() => { screen = createScreen(); });
afterEach(() => screen.remove());

test('every row says how it was entered, and whether it counts', () => {
  render([row('a', 2000, { time: 480, verificationStatus: 'verified' }), row('b', 5000), row('c', 9000, { verificationStatus: 'pending_review' }), row('d', 100, { verificationStatus: 'rejected' })]);
  expect(screen.text('.modal > p')).toBe('4 rows, newest first. Paces are per 500 m.');
  const [timed, byHand, waiting, rejected] = screen.texts('.rc-logbook-rows > li');
  expect(timed).toContain('Photo verified');
  expect(timed).toContain('2,000 m8:00 at 2:00');
  expect(byHand).toContain('Entered by hand');
  expect(byHand).toContain('No time');
  expect(waiting).toContain('Waiting for approval, not counted yet');
  expect(rejected).toContain('Not approved, not counted');
});

test('a row can be deleted, but not twice at once', () => {
  render([row('a', 2000), row('b', 5000)], { deletingEntryId: 'b' });
  const [first, second] = screen.buttons(/^Delete /);
  expect(second.disabled).toBe(true);
  screen.click(first);
  expect(context.handleDeleteEntry.mock.calls).toEqual([['a', 2000]]);
});

test('an empty logbook tells what will be here', () => {
  render([]);
  expect(screen.text('.modal > p')).toBe('Still empty. Your first row will be the first line here.');
  screen.click('Close your logbook');
  expect(context.setShowSessionHistory).toHaveBeenCalledWith(false);
});
