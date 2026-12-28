import { formatDistance, formatRemaining } from './distance';
import { formatTimeDisplay } from './formatters';

const count = value => Number(value).toLocaleString('en-US');

// "72.1 km of 75 km". Some distance and time badges count rows rather than meters or seconds.
export function formatAchievementProgress(achievement, { current, target }) {
  if (achievement.category === 'distance' && target >= 500) return `${formatDistance(current, 1)} of ${formatRemaining(target)}`;
  if (achievement.category === 'time' && target >= 60) return `${formatTimeDisplay(current)} of ${formatTimeDisplay(target)}`;
  return `${count(current)} of ${count(target)}${achievement.category === 'calories' ? '\u00a0cal' : ''}`;
}
