import React, { useState } from 'react';
import { createScreen } from '../testing/screen';
import StorySlides from './StorySlides';

let screen;
const onClose = jest.fn();
const onShare = jest.fn();
const slides = ['One', 'Two', 'Three'].map(title => ({ key: title, title, text: `Text of ${title}.` }));
const Story = props => {
  const [index, setIndex] = useState(0);
  return <StorySlides label="A story" slides={slides} index={index} setIndex={setIndex} user={{ id: 'me', name: 'Alex' }} onClose={onClose} shareLabel="Share it" {...props} />;
};
const title = () => screen.text('.rc-slide h2');

beforeEach(() => { jest.clearAllMocks(); screen = createScreen(); });
afterEach(() => screen.remove());

test('the buttons turn one page at a time, and the last page offers to share', () => {
  screen.render(<Story onShare={onShare} />);
  expect(title()).toBe('One');
  expect(screen.text('.rc-sr')).toBe('1 of 3');
  expect(screen.buttons('Back')).toHaveLength(0);
  screen.click('Next');
  screen.click('Next');
  expect(title()).toBe('Three');
  screen.key('ArrowLeft');
  expect(title()).toBe('Two');
  screen.click('Back');
  expect(title()).toBe('One');
  screen.click('Next');
  screen.click('Next');
  screen.click('Share it');
  expect(onShare).toHaveBeenCalledTimes(1);
  expect(onClose).not.toHaveBeenCalled();
  screen.click('Done');
  expect(onClose).toHaveBeenCalledTimes(1);
});

test('without anything to share the last page just ends the story', () => {
  screen.render(<Story />);
  screen.key('ArrowRight');
  screen.key('ArrowRight');
  expect(screen.buttons('Share it')).toHaveLength(0);
  screen.click('Done');
  expect(onClose).toHaveBeenCalledTimes(1);
});

test('the arrow keys stop at both ends, Tab stays inside and Escape closes', () => {
  screen.render(<Story />);
  expect(document.activeElement).toBe(screen.find('.rc-slide'));
  screen.key('ArrowLeft');
  expect(title()).toBe('One');
  ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight'].forEach(key => screen.key(key));
  expect(title()).toBe('Three');
  screen.key('Tab');
  expect(document.activeElement).toBe(screen.button('Close'));
  screen.key('Tab', { shiftKey: true });
  expect(document.activeElement).toBe(screen.button('Done'));
  screen.key('Escape');
  expect(onClose).toHaveBeenCalledTimes(1);
});

test('a tap on the left third goes back and any other tap goes on', () => {
  screen.render(<Story />);
  const story = screen.find('.rc-slide');
  story.getBoundingClientRect = () => ({ left: 0, width: 300 });
  const tap = clientX => screen.click({ __proto__: Element.prototype, focus() {}, click: () => story.dispatchEvent(new MouseEvent('click', { clientX, bubbles: true })) });
  tap(200);
  expect(title()).toBe('Two');
  tap(40);
  expect(title()).toBe('One');
});
