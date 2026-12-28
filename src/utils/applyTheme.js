import { getActiveHoliday } from '../constants/holidays';
import { DEFAULT_THEME, THEMES } from '../constants/themes';

// Holiday colours are made for a dark page and leave the text colours alone. On a light theme that would be dark text on
// a dark page, so for that one day they go on top of the default theme instead.
export function getPageColors(themeId, holiday) {
  const chosen = THEMES[themeId];
  const theme = holiday && chosen?.light ? THEMES[DEFAULT_THEME] : chosen;
  return theme && { id: theme.id, colors: { ...theme.colors, ...holiday?.colorOverrides } };
}

// Puts the colours on the page as CSS variables: bgCardHover becomes --bg-card-hover.
export function applyTheme(themeId, now = new Date()) {
  const holiday = getActiveHoliday(now);
  const page = getPageColors(themeId, holiday);
  if (!page) return;
  const root = document.documentElement;
  root.setAttribute('data-theme', page.id);
  root.setAttribute('data-holiday', holiday?.id || '');
  Object.entries(page.colors).forEach(([name, value]) => {
    root.style.setProperty(`--${name.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}`, value);
  });
}
