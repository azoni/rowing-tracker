import React from 'react';
import confetti from 'canvas-confetti';
import { useApp } from '../context/AppContext';
import { APP_VERSION, CHANGELOG } from '../constants';
import { createScreen } from '../testing/screen';
import { ChangelogModal, InstallPrompt, PhotoModal, PRModal } from './SmallModals';

jest.mock('../context/AppContext', () => ({ useApp: jest.fn() }));
jest.mock('canvas-confetti', () => jest.fn());

let screen;
const render = (element, context) => { useApp.mockReturnValue(context); screen.render(element); };

beforeEach(() => { screen = createScreen(); });
afterEach(() => screen.remove());

test('a personal best names the distance and closes with Escape', () => {
  const setShowPRModal = jest.fn();
  render(<PRModal />, { showPRModal: 12345, setShowPRModal });
  expect(screen.text('.rc-record')).toContain('Your longest row yet12,345 m');
  expect(confetti).toHaveBeenCalledTimes(1);
  screen.key('Escape');
  expect(setShowPRModal).toHaveBeenCalledWith(null);
});

test('a photo window says whose row it is and where it stands', () => {
  const setShowPhotoModal = jest.fn();
  render(<PhotoModal />, { setShowPhotoModal, showPhotoModal: { url: 'photo.jpg', entry: { meters: 5000, date: new Date(2026, 9, 14).toISOString(), user: { name: 'Sam Rivera' }, verificationStatus: 'pending_review', verificationDetails: { confidence: 62 } } } });
  ['Sam Rivera', '5,000 m', 'Waiting for approval', 'Confidence: 62%'].forEach(text => expect(screen.text()).toContain(text));
  screen.click('Close the photo');
  expect(setShowPhotoModal).toHaveBeenCalledWith(null);
});

test('what’s new shows the version people really have', () => {
  const setShowChangelogModal = jest.fn();
  render(<ChangelogModal />, { showChangelogModal: true, setShowChangelogModal });
  expect(CHANGELOG[0].version).toBe(APP_VERSION);
  expect(screen.text()).toContain(`You have version ${APP_VERSION}.`);
  expect(screen.texts('section:first-of-type li')).toEqual(CHANGELOG[0].changes);
  screen.click('Got it');
  expect(setShowChangelogModal).toHaveBeenCalledWith(false);
});

test('putting the app on the home screen is explained for each kind of phone', () => {
  const actions = { showInstallPrompt: true, isStandalone: false, handleInstallClick: jest.fn(), dismissInstallPrompt: jest.fn() };
  render(<InstallPrompt />, { ...actions, isIOS: false, deferredPrompt: {} });
  screen.click('Install');
  expect(actions.handleInstallClick).toHaveBeenCalledTimes(1);
  render(<InstallPrompt />, { ...actions, isIOS: true, deferredPrompt: null });
  expect(screen.text()).toContain('Tap the Share button in Safari');
  expect(screen.buttons('Install')).toHaveLength(0);
  screen.click('Got it');
  expect(actions.dismissInstallPrompt).toHaveBeenCalledTimes(1);
  render(<InstallPrompt />, { ...actions, isStandalone: true });
  expect(screen.text()).toBe('');
});
