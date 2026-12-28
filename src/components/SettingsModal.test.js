import React from 'react';
import { updateDoc } from 'firebase/firestore';
import { useApp } from '../context/AppContext';
import { THEME_LIST } from '../constants';
import { createScreen } from '../testing/screen';
import SettingsModal from './SettingsModal';

jest.mock('../context/AppContext', () => ({ useApp: jest.fn() }));
jest.mock('../firebase', () => ({ db: {} }));
jest.mock('firebase/firestore', () => ({ doc: (db, ...path) => path.join('/'), updateDoc: jest.fn() }));

let screen;
let context;
const render = (profile = {}, extra = {}) => {
  context = {
    showSettingsModal: true, currentUser: { uid: 'me' }, userProfile: { id: 'me', name: 'Alex Morgan', ...profile }, newUsername: '', usernameStatus: null, currentTheme: THEME_LIST[0].id,
    ...Object.fromEntries(['setShowSettingsModal', 'setShowAvatarBuilder', 'handleUsernameChange', 'setCurrentTheme', 'setShowSessionHistory', 'setShowWrapped', 'setWrappedSlide',
      'setShowMonthlyRecap', 'setMonthlyRecapSlide', 'handleSignOut', 'showToast', 'handleProfilePicUpload'].map(name => [name, jest.fn()])), ...extra,
  };
  useApp.mockReturnValue(context);
  screen.render(<SettingsModal />);
};
const saved = () => updateDoc.mock.calls.map(([path, change]) => ({ path, change }));

beforeEach(() => { updateDoc.mockReset(); updateDoc.mockResolvedValue(); screen = createScreen(); });
afterEach(() => screen.remove());

test('a username is saved only when it is free, in small letters', async () => {
  render({}, { newUsername: 'AlexM', usernameStatus: 'taken' });
  expect(screen.text('#username-hint')).toBe('Someone else has this one.');
  expect(screen.button('Save').disabled).toBe(true);
  render({}, { newUsername: 'AlexM', usernameStatus: 'available' });
  await screen.clickAndWait('Save');
  expect(saved()).toEqual([{ path: 'users/me', change: { username: 'alexm' } }]);
  expect(context.handleUsernameChange).toHaveBeenCalledWith('');
  expect(context.showToast).toHaveBeenCalledWith('Username saved.', 'success', 2500);
});

test('a change that could not be saved says so', async () => {
  const quiet = jest.spyOn(console, 'error').mockImplementation(() => {});
  updateDoc.mockRejectedValue(new Error('offline'));
  render({}, { newUsername: 'alexm', usernameStatus: 'available' });
  await screen.clickAndWait('Save');
  expect(context.showToast).toHaveBeenCalledWith('That didn’t save. Please try again.');
  expect(context.handleUsernameChange).not.toHaveBeenCalled();
  quiet.mockRestore();
});

test('choosing a machine always writes a name the database accepts', () => {
  render();
  const machine = screen.find('[aria-label="The machine you usually row on"]');
  screen.type(machine, 'other');
  screen.type(machine, 'hydrow');
  expect(saved().map(({ change }) => change)).toEqual([{ defaultMachine: 'other', customMachineName: null }, { defaultMachine: 'hydrow', customMachineName: null }]);
});

test('a machine we know under another name is offered, and so is the one used last time', () => {
  render({ defaultMachine: 'other', customMachineName: 'c2 pm5' });
  screen.click('Use Concept2 PM5');
  render({ lastUsedMachine: 'other', lastUsedMachineCustomName: 'Garage rower' });
  expect(screen.text()).toContain('Last time you used Garage rower.');
  screen.click('Use it from now on');
  expect(saved().map(({ change }) => change)).toEqual([{ defaultMachine: 'concept2_pm5', customMachineName: null }, { defaultMachine: 'other', customMachineName: 'Garage rower' }]);
});

test('every link opens its window and closes the settings behind it', () => {
  render();
  screen.click('Your logbook');
  screen.click('Last month in rowing');
  screen.click(screen.buttons(/^Your \d{4} in rowing$/)[0]);
  screen.click('Draw an avatar');
  [context.setShowSessionHistory, context.setShowMonthlyRecap, context.setShowWrapped, context.setShowAvatarBuilder].forEach(open => expect(open).toHaveBeenCalledWith(true));
  screen.click('Sign out');
  expect(context.handleSignOut).toHaveBeenCalledTimes(1);
  expect(context.setShowSettingsModal.mock.calls).toEqual(Array(5).fill([false]));
});

test('colors change at once and the chosen ones are marked', () => {
  render();
  expect(screen.texts('.rc-settings-themes button[aria-pressed="true"]')).toEqual([THEME_LIST[0].name]);
  screen.click(THEME_LIST[1].name);
  expect(context.setCurrentTheme.mock.calls).toEqual([[THEME_LIST[1].id]]);
});
