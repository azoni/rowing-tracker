import React, { act } from 'react';
import { createScreen } from '../testing/screen';
import AvatarOrPhoto from './Avatar';

test('a photo that can’t be loaded gives way to the initial, and a new photo gets its own chance', () => {
  const screen = createScreen();
  const user = { id: 'me', name: 'alex', photoURL: 'old.jpg' };
  screen.render(<AvatarOrPhoto user={user} />);
  act(() => { screen.find('img').dispatchEvent(new Event('error')); });
  expect(screen.find('img')).toBeNull();
  expect(screen.text('[data-crew-initial]')).toBe('A');
  screen.render(<AvatarOrPhoto user={{ ...user, photoURL: 'new.jpg' }} />);
  expect(screen.find('img').getAttribute('src')).toBe('new.jpg');
  screen.render(<AvatarOrPhoto user={{ ...user, avatar: { head: 'round' } }} />);
  expect(screen.find('svg.avatar-svg')).not.toBeNull();
  screen.remove();
});
