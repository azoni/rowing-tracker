import React, { act } from 'react';
import { createScreen } from '../testing/screen';
import RowCelebration from './RowCelebration';

let screen;
const onComplete = jest.fn();
const render = () => screen.render(<RowCelebration meters={5230} user={{ id: 'me', name: 'Alex' }} onComplete={onComplete} />);

beforeEach(() => { jest.useFakeTimers('modern'); jest.clearAllMocks(); screen = createScreen(); });
afterEach(() => { screen.remove(); delete window.matchMedia; jest.useRealTimers(); });

test('the meters count up to exactly what was rowed, then it moves on once', () => {
  render();
  expect(screen.text('.rc-saved-meters')).toBe('0 m');
  act(() => { jest.advanceTimersByTime(1000); });
  expect(screen.text('[role="status"]')).toBe('');
  act(() => { jest.advanceTimersByTime(1200); });
  expect(screen.text('.rc-saved-meters')).toBe('5,230 m');
  expect(screen.text('[role="status"]')).toBe('Saved. 5,230 m in your logbook.');
  expect(onComplete).not.toHaveBeenCalled();
  act(() => { jest.advanceTimersByTime(5000); });
  expect(onComplete).toHaveBeenCalledTimes(1);
});

test('with reduced motion the number is simply there', () => {
  window.matchMedia = () => ({ matches: true });
  render();
  expect(screen.text('.rc-saved-meters')).toBe('5,230 m');
  expect(screen.text('[role="status"]')).toBe('Saved. 5,230 m in your logbook.');
});

test('nobody has to wait for it', () => {
  render();
  screen.click('Go on');
  expect(onComplete).toHaveBeenCalledTimes(1);
});
