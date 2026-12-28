import { THEME_LIST, getActiveHoliday } from '../constants';
import { applyTheme, getPageColors } from './applyTheme';

const brightness = hex => {
  const [r, g, b] = [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16) / 255).map(part => part <= .03928 ? part / 12.92 : ((part + .055) / 1.055) ** 2.4);
  return .2126 * r + .7152 * g + .0722 * b;
};
const contrast = (a, b) => { const [dark, light] = [brightness(a), brightness(b)].sort((x, y) => x - y); return (light + .05) / (dark + .05); };

test('text is readable in every theme on every day of the year, holidays included', () => {
  const days = [...Array(365)].map((_, day) => getActiveHoliday(new Date(2027, 0, 1 + day)));
  const holidays = [null, ...new Set(days.filter(Boolean))];
  expect(holidays.length).toBeGreaterThan(15);
  const unreadable = THEME_LIST.flatMap(theme => holidays.flatMap(holiday => {
    const { colors } = getPageColors(theme.id, holiday);
    return [['textPrimary', 'bgDark'], ['textPrimary', 'bgCard'], ['textSecondary', 'bgDark'], ['textSecondary', 'bgCard']]
      .filter(([text, page]) => contrast(colors[text], colors[page]) < 4.5).map(([text, page]) => `${theme.id}, ${holiday?.id || 'every day'}: ${text} on ${page}`);
  }));
  expect(unreadable).toEqual([]);
});

test('every theme sets the same colours, so changing it never leaves an old one behind', () => {
  const [first, ...others] = THEME_LIST.map(theme => Object.keys(theme.colors).sort());
  others.forEach(names => expect(names).toEqual(first));
});

test('the chosen colours are put on the page, and a light theme rests on a holiday', () => {
  const root = document.documentElement;
  applyTheme('morning-lake', new Date(2027, 0, 5));
  expect(root.getAttribute('data-theme')).toBe('morning-lake');
  expect(root.style.getPropertyValue('--bg-card-hover')).toBe('#DCE7E7');
  applyTheme('morning-lake', new Date(2027, 0, 1));
  expect([root.getAttribute('data-theme'), root.getAttribute('data-holiday')]).toEqual(['boathouse-classic', 'new-years']);
  expect(root.style.getPropertyValue('--text-primary')).toBe('#F2F5F1');
  applyTheme('no such theme', new Date(2027, 0, 5));
  expect(root.getAttribute('data-theme')).toBe('boathouse-classic');
});
