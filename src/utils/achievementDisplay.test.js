import { plain } from '../testing/screen';
import { formatAchievementProgress } from './achievementDisplay';

const progress = (category, current, target) => plain(formatAchievementProgress({ category }, { current, target }));

test('progress never claims a badge is reached before it is', () => {
  expect(progress('distance', 74960, 75000)).toBe('74.9 km of 75 km');
  expect(progress('distance', 40000, 42195)).toBe('40 km of 42.2 km');
  expect(progress('distance', 480.6, 500)).toBe('480 m of 500 m');
});

test('badges that count rows, minutes or calories say so', () => {
  expect(progress('distance', 4, 5)).toBe('4 of 5');
  expect(progress('time', 1728, 1800)).toBe('28:48 of 30:00');
  expect(progress('time', 3, 10)).toBe('3 of 10');
  expect(progress('calories', 4622, 5000)).toBe('4,622 of 5,000 cal');
});
