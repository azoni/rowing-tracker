import React from 'react';
import { useApp } from '../context/AppContext';
import { createScreen } from '../testing/screen';
import AvatarBuilder from './AvatarBuilder';

jest.mock('../context/AppContext', () => ({ useApp: jest.fn() }));

let screen;
let context;
const render = profile => {
  context = {
    showAvatarBuilder: true, setShowAvatarBuilder: jest.fn(), currentUser: { uid: 'me' }, userProfile: { id: 'me', name: 'Alex', ...profile }, saveAvatar: jest.fn(),
    getAchievementProgress: () => ({ current: 3200, target: 10000 }),
  };
  useApp.mockReturnValue(context);
  screen.render(<AvatarBuilder />);
};
const options = part => screen.all('.rc-draw-options').find(group => group.getAttribute('aria-label') === part);
const option = (part, name) => [...options(part).children].find(button => button.textContent.replace(', locked', '') === name);

beforeEach(() => { screen = createScreen(); });
afterEach(() => screen.remove());

test('it starts from your own avatar and saves the whole of it', () => {
  render({ avatar: { head: 'oval', hair: 'long', eyes: 'happy' } });
  expect(option('Head', 'Oval').getAttribute('aria-pressed')).toBe('true');
  screen.click(option('Mouth', 'Grin'));
  screen.click('Save avatar');
  expect(context.saveAvatar).toHaveBeenCalledTimes(1);
  expect(context.saveAvatar).toHaveBeenCalledWith(expect.objectContaining({ head: 'oval', hair: 'long', eyes: 'happy', mouth: 'grin' }));
  expect(context.setShowAvatarBuilder).toHaveBeenCalledWith(false);
});

test('a locked part says which badge opens it and how far you are, and is not put on', () => {
  render({});
  screen.click(option('Eyes', 'Determined'));
  expect(option('Eyes', 'Determined').getAttribute('aria-pressed')).toBe('false');
  expect(screen.text('[role="status"]')).toMatch(/^Determined is uncommon\. Earn the badge “.+” to use it: .+ You’re at 3\.2 km of 10 km\.$/);
  render({ unlockedAchievements: { first_10k: '2026-10-01' } });
  screen.click(option('Eyes', 'Determined'));
  expect(option('Eyes', 'Determined').getAttribute('aria-pressed')).toBe('true');
});

test('leaving without saving changes nothing', () => {
  render({});
  screen.click(option('Mouth', 'Grin'));
  screen.key('Escape');
  expect(context.saveAvatar).not.toHaveBeenCalled();
  expect(context.setShowAvatarBuilder).toHaveBeenCalledWith(false);
});
