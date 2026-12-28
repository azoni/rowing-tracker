import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { createScreen } from '../testing/screen';
import { shareCard } from '../utils/shareCard';
import { getYearSummary } from '../utils/yearSummary';
import WrappedModal from './WrappedModal';

jest.mock('../context/AppContext', () => ({ useApp: jest.fn() }));
jest.mock('../utils/shareCard', () => ({ shareCard: jest.fn() }));

let screen;
const setShowWrapped = jest.fn();
const users = {
  me: { id: 'me', name: 'Alex Morgan', unlockedAchievements: { first_row: new Date(2026, 2, 3).toISOString() } },
  sam: { id: 'sam', name: 'Sam Rivera' },
};
const row = (id, meters, month, day, extra = {}) => ({ id, userId: 'me', meters, date: new Date(2026, month, day, 9).toISOString(), ...extra });

// The window with the real summary behind it, so the two can't drift apart.
const Year = ({ entries }) => {
  const [wrappedSlide, setWrappedSlide] = useState(0);
  useApp.mockReturnValue({
    showWrapped: true, setShowWrapped, currentUser: { uid: 'me' }, userProfile: users.me, wrappedSlide, setWrappedSlide, wrappedCardRef: { current: null }, showToast: jest.fn(),
    getWrappedStats: userId => getYearSummary({ entries, users, userId, now: new Date(2026, 11, 20) }),
  });
  return <WrappedModal />;
};
const pages = () => {
  const seen = [];
  do seen.push(screen.texts('.rc-slide-page > :not(.rc-sr)').join(' ')); while (screen.buttons('Next').length && (screen.click('Next') || true));
  return seen;
};

beforeEach(() => { jest.clearAllMocks(); screen = createScreen(); });
afterEach(() => screen.remove());

test('the year is told in whole sentences, one fact per page, and ends with a card to share', () => {
  screen.render(<Year entries={[row('a', 4000, 2, 2), row('b', 6000, 2, 3), row('c', 2000, 5, 8), row('sam', 50000, 1, 1, { userId: 'sam' }), row('waiting', 90000, 5, 9, { verificationStatus: 'pending_review' })]} />);
  const told = pages();
  expect(told[0]).toContain('Your 2026 in rowing');
  expect(told[0]).toContain('Alex, here’s what your year added up to.');
  expect(told[1]).toContain('You rowed 12,000 m. That’s 4 times across the Golden Gate Bridge.');
  expect(told[2]).toContain('You showed up 3 times. On 3 different days.');
  expect(told.join(' ')).toContain('March was your biggest month. 10,000 m in that month alone.');
  expect(told.join(' ')).toContain('Your longest row: 6,000 m. On March 3, in one go.');
  expect(told.join(' ')).toContain('You reached Deckhand. Up from Landlubber at the start of the year.');
  expect(told.join(' ')).toContain('You’re second of 2 rowers.');
  expect(told[told.length - 1]).toContain('Alex Morgan rowed12 km');
  screen.click('Share your year');
  expect(shareCard).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ file: 'row-crew-2026.png', title: 'My 2026 with Row Crew' }));
});

test('one row makes a short year, not a page of ones', () => {
  screen.render(<Year entries={[row('a', 2000, 2, 2)]} />);
  const told = pages().join(' ');
  expect(told).toContain('You showed up once. That’s how it starts.');
  expect(told).not.toMatch(/days in a row\.|was your day|rowers\.|Golden Gate/);
});

test('a year without a row has nothing to share, only an invitation', () => {
  screen.render(<Year entries={[]} />);
  expect(screen.text('.rc-slide-page')).toContain('It’s still an empty page.');
  screen.click('Next');
  expect(screen.text('.rc-slide-page')).toContain('Your rank today: Landlubber.');
  expect(screen.buttons('Share your year')).toHaveLength(0);
  screen.click('Done');
  expect(setShowWrapped).toHaveBeenCalledWith(false);
});
