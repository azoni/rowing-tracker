import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { createScreen } from '../testing/screen';
import SetupModal from './SetupModal';

jest.mock('../context/AppContext', () => ({ useApp: jest.fn() }));

const handleCreateProfile = jest.fn();
const handleSignOut = jest.fn();
const Setup = ({ name = '' }) => {
  const [displayName, setDisplayName] = useState(name);
  useApp.mockReturnValue({ showSetupModal: true, currentUser: { uid: 'me' }, displayName, setDisplayName, generateUsernameFromName: text => text.toLowerCase().replace(/\W/g, ''), handleCreateProfile, handleSignOut });
  return <SetupModal />;
};

test('joining needs a name, and only then', () => {
  const screen = createScreen();
  screen.render(<Setup />);
  expect(document.activeElement).toBe(screen.find('#setup-name'));
  expect(screen.button('Join the crew').disabled).toBe(true);
  screen.type(screen.find('#setup-name'), '   ');
  expect(screen.button('Join the crew').disabled).toBe(true);
  screen.type(screen.find('#setup-name'), 'Alex Morgan');
  expect(screen.text('small')).toBe('Your username will be @alexmorgan');
  screen.click('Join the crew');
  expect(handleCreateProfile).toHaveBeenCalledTimes(1);
  // Escape has nowhere to go here: there is no app without a name.
  screen.key('Escape');
  expect(screen.find('.setup-modal')).not.toBeNull();
  screen.click('Not now, sign me out');
  expect(handleSignOut).toHaveBeenCalledTimes(1);
  screen.remove();
});
