import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { createScreen } from '../testing/screen';
import AdminPanel from './AdminPanel';

jest.mock('../context/AppContext', () => ({ useApp: jest.fn() }));
jest.mock('../firebase', () => ({ db: {} }));
jest.mock('firebase/firestore', () => ({}));

let screen;
let context;
const waiting = (id, userName, meters, extra = {}) => ({ id, userName, meters, date: new Date(2026, 9, 14, 9).toISOString(), verificationDetails: {}, ...extra });
const Panel = ({ rows = [], isAdmin = true }) => {
  const [reviewingEntry, setReviewingEntry] = useState(null);
  const [adjustedMeters, setAdjustedMeters] = useState('');
  const [reviewNote, setReviewNote] = useState('');
  context = {
    showAdminPanel: true, isAdmin, users: {}, pendingReviews: rows, adminStats: { verified: 40, pending: rows.length, rejected: 1 },
    reviewingEntry, setReviewingEntry, adjustedMeters, setAdjustedMeters, reviewNote, setReviewNote,
    ...Object.fromEntries(['setShowAdminPanel', 'loadPendingReviews', 'handleReviewEntry', 'setShowPhotoModal', 'setShowMonthlyRecap', 'setMonthlyRecapSlide', 'setMonthlyRecapMonth'].map(name => [name, jest.fn()])),
  };
  useApp.mockReturnValue(context);
  return <AdminPanel />;
};

beforeEach(() => { screen = createScreen(); });
afterEach(() => screen.remove());

test('nobody but an admin sees the panel', () => {
  screen.render(<Panel isAdmin={false} rows={[waiting('a', 'Sam', 2000)]} />);
  expect(screen.text()).toBe('');
});

test('waiting rows come first, with what the AI read, and one decision at a time', () => {
  screen.render(<Panel rows={[waiting('a', 'Sam Rivera', 2000, { verificationDetails: { extractedMeters: 1980, confidence: 62, flags: ['blurry'] } }), waiting('b', 'Ana Flores', 5000)]} />);
  expect(screen.text('h3')).toBe('2 rows waiting for you');
  expect(screen.texts('.rc-admin-waiting > li > p')).toEqual(['Our AI read 1,980 m and is 62% sure. Flags: blurry.', 'Our AI couldn’t read the distance.']);

  screen.click(screen.buttons('Decide')[0]);
  screen.type(screen.find('.rc-admin-review input[type="number"]'), '1980');
  expect(screen.find('.rc-admin-review input[type="number"]').value).toBe('1980');
  // A correction meant for one row must never end up on another.
  screen.click('Decide');
  expect(screen.find('.rc-admin-review input[type="number"]').value).toBe('');
  expect(screen.find('.rc-admin-review input[type="number"]').placeholder).toBe('5000');
  screen.click('Approve');
  expect(context.handleReviewEntry.mock.calls).toEqual([['b', 'approve']]);
  screen.click('Don’t approve');
  expect(context.handleReviewEntry).toHaveBeenLastCalledWith('b', 'reject');
});

test('an empty list says so, and Escape leaves', () => {
  screen.render(<Panel />);
  expect(screen.text('h3')).toBe('Nothing is waiting');
  screen.click('Check again');
  expect(context.loadPendingReviews).toHaveBeenCalledTimes(1);
  screen.key('Escape');
  expect(context.setShowAdminPanel).toHaveBeenCalledWith(false);
});

test('the running month can be previewed as a recap', () => {
  screen.render(<Panel />);
  screen.click('Preview this month’s recap');
  const now = new Date();
  expect(context.setMonthlyRecapMonth).toHaveBeenCalledWith({ month: now.getMonth(), year: now.getFullYear() });
  expect(context.setShowMonthlyRecap).toHaveBeenCalledWith(true);
});
