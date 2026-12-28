import { act } from 'react';
import { createRoot } from 'react-dom/client';

// For tests: mounts a component and reads it the way a person would, by plain text and by the names of the buttons.
export const plain = value => String(value?.textContent ?? value ?? '').replace(/\s+/g, ' ').trim();
const nameOf = element => plain(element.getAttribute('aria-label') || element.textContent);

export function createScreen() {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const find = selector => container.querySelector(selector);
  const all = selector => [...container.querySelectorAll(selector)];
  const buttons = name => all('button').filter(element => name instanceof RegExp ? name.test(nameOf(element)) : nameOf(element) === name);
  const button = name => {
    const matches = buttons(name);
    if (matches.length !== 1) throw new Error(`${matches.length} buttons are named ${name}. There are: ${all('button').map(nameOf).join(' | ')}`);
    return matches[0];
  };
  const press = target => { const element = target instanceof Element ? target : button(target); element.focus(); element.click(); };
  return {
    container, find, all, button, buttons,
    render: element => act(() => root.render(element)),
    click: target => act(() => press(target)),
    // For handlers that wait for something, such as saving.
    clickAndWait: target => act(async () => press(target)),
    type: (element, value) => act(() => {
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), 'value').set.call(element, value);
      element.dispatchEvent(new Event(element.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
    }),
    key: (key, options) => act(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options })); }),
    text: selector => plain(selector ? find(selector) : container),
    texts: selector => all(selector).map(plain),
    remove: () => { act(() => root.unmount()); container.remove(); },
  };
}
