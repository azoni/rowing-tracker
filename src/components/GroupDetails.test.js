import React from 'react';
import { useApp } from '../context/AppContext';
import { createScreen } from '../testing/screen';
import GroupDetails from './GroupDetails';

jest.mock('../context/AppContext', () => ({ useApp: jest.fn() }));

let screen;
beforeEach(() => { screen = createScreen(); });
afterEach(() => { screen.remove(); jest.restoreAllMocks(); });

test('group actions keep their callbacks, and leaving a group asks first', () => {
  const context = {
    currentUser: { uid: 'me' }, selectedGroupId: 'actual-group', challenges: [], isGroupAdmin: () => true,
    getSelectedGroup: () => ({ id: 'actual-group', name: 'Dawn crew', memberIds: ['me', 'a'], inviteCode: 'CREW' }),
    setShowManageMembersModal: jest.fn(), handleLeaveGroup: jest.fn(),
  };
  useApp.mockReturnValue(context);
  const confirm = jest.spyOn(window, 'confirm').mockReturnValue(false);
  screen.render(<GroupDetails />);
  expect(screen.find('details').open).toBe(false);
  screen.click('Manage');
  expect(context.setShowManageMembersModal).toHaveBeenCalledWith(true);
  screen.click('Leave');
  expect(context.handleLeaveGroup).not.toHaveBeenCalled();
  confirm.mockReturnValue(true);
  screen.click('Leave');
  expect(context.handleLeaveGroup).toHaveBeenCalledWith('actual-group');
});

test('nothing is shown without a group, or while it is still loading', () => {
  useApp.mockReturnValue({ selectedGroupId: null, getSelectedGroup: () => null, challenges: [] });
  screen.render(<GroupDetails />);
  expect(screen.text()).toBe('');
  useApp.mockReturnValue({ selectedGroupId: 'loading', getSelectedGroup: () => undefined, challenges: [] });
  screen.render(<GroupDetails />);
  expect(screen.text()).toBe('');
});
