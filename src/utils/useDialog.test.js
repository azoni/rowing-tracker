import React, { useState } from 'react';
import { createScreen } from '../testing/screen';
import useDialog from './useDialog';

const Window = ({ name, onClose, children }) => <div role="dialog" aria-label={name} tabIndex={-1} ref={useDialog(true, onClose)}>{children}<button onClick={onClose}>Close {name}</button></div>;
const Screen = () => {
  const [first, setFirst] = useState(false);
  const [second, setSecond] = useState(false);
  return <><button onClick={() => setFirst(true)}>Open</button>
    {first && <Window name="settings" onClose={() => setFirst(false)}><button onClick={() => setSecond(true)}>Draw</button></Window>}
    {second && <Window name="avatar" onClose={() => setSecond(false)} />}</>;
};
let screen;
const focused = () => document.activeElement.getAttribute('aria-label') || document.activeElement.textContent;
beforeEach(() => { screen = createScreen(); screen.render(<Screen />); });
afterEach(() => screen.remove());

test('focus moves into a window, stays inside it, and returns to the button that opened it', () => {
  screen.click('Open');
  expect(focused()).toBe('settings');
  screen.key('Tab');
  expect(focused()).toBe('Draw');
  screen.key('Tab', { shiftKey: true });
  expect(focused()).toBe('Close settings');
  screen.key('Tab');
  expect(focused()).toBe('Draw');
  screen.key('Escape');
  expect(screen.find('[role="dialog"]')).toBeNull();
  expect(focused()).toBe('Open');
});

test('Escape closes the upper window first', () => {
  screen.click('Open');
  screen.click('Draw');
  expect(screen.all('[role="dialog"]')).toHaveLength(2);
  screen.key('Escape');
  expect(screen.all('[role="dialog"]').map(node => node.getAttribute('aria-label'))).toEqual(['settings']);
  expect(focused()).toBe('Draw');
  screen.key('Escape');
  expect(screen.find('[role="dialog"]')).toBeNull();
});
