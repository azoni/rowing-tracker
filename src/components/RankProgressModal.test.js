import React from 'react';
import { useApp } from '../context/AppContext';
import { RANKS } from '../constants';
import { createScreen } from '../testing/screen';
import RankProgressModal from './RankProgressModal';

jest.mock('../context/AppContext', () => ({ useApp: jest.fn() }));

test('your rank comes from the rows that count, not from the counter in your profile', () => {
  const screen = createScreen();
  const setShowRankProgressModal = jest.fn();
  const render = totalMeters => {
    useApp.mockReturnValue({ showRankProgressModal: true, setShowRankProgressModal, currentUser: { uid: 'me' }, userProfile: { id: 'me', totalMeters: 999999 }, leaderboardStats: { byUser: { me: { totalMeters } } } });
    screen.render(<RankProgressModal />);
  };
  render(12000);
  expect(screen.text('.modal > p')).toBe('You’ve rowed 12 km. Your rank is Deckhand, and Oar Dipper is 3 km away.');
  expect(screen.all('.rc-ranks > li')).toHaveLength(RANKS.length);
  expect(screen.texts('[aria-current="true"]')).toEqual(['DeckhandFrom 5 kmYou']);
  expect([screen.find('progress').value, screen.find('progress').max]).toEqual([7000, 10000]);
  render(10000000);
  expect(screen.text('.modal > p')).toBe('You’ve rowed 10,000 km. Your rank is Immortal.');
  expect(screen.find('progress')).toBeNull();
  screen.key('Escape');
  expect(setShowRankProgressModal).toHaveBeenCalledWith(false);
  screen.remove();
});
