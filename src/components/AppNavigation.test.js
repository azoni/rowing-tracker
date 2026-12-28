import React from 'react';
import { useApp } from '../context/AppContext';
import { createScreen } from '../testing/screen';
import AppNavigation from './AppNavigation';

jest.mock('../context/AppContext', () => ({ useApp: jest.fn() }));

test('members get their own page and a way to log a row; visitors get the badges', () => {
  window.scrollTo = jest.fn();
  const screen = createScreen();
  const context = { currentUser: { uid: 'me' }, userProfile: { id: 'me', name: 'Alex' }, activeTab: 'leaderboard', setActiveTab: jest.fn(), setShowLogModal: jest.fn() };
  useApp.mockReturnValue(context);
  screen.render(<AppNavigation />);
  expect(screen.all('button').map(button => button.lastChild.textContent)).toEqual(['Home', 'Activity', 'Log a row', 'Crew', 'You']);
  expect(screen.texts('[aria-current="page"]')).toEqual(['Crew']);
  screen.click('Log a row');
  expect(context.setShowLogModal).toHaveBeenCalledWith(true);
  screen.click('Activity');
  expect(context.setActiveTab).toHaveBeenCalledWith('feed');

  useApp.mockReturnValue({ ...context, currentUser: null, userProfile: null, activeTab: 'home' });
  screen.render(<AppNavigation />);
  expect(screen.texts('button')).toEqual(['Home', 'Activity', 'Crew', 'Badges']);
  screen.remove();
});
