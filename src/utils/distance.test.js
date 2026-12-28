import { firstName, formatDistance, formatExactMeters, formatGoal, formatRemaining, formatScore, listNames, ordinal, plural } from './distance';

const plain = text => text.replace(/\u00a0/g, ' ');

test('a distance always has its unit, and the unit never lands on a line of its own', () => {
  expect([0, 999.9, 1000, 5526, 99940, 951432, NaN, -5].map(meters => plain(formatDistance(meters)))).toEqual(['0 m', '999 m', '1 km', '5.5 km', '99.9 km', '951 km', '0 m', '0 m']);
  expect(plain(formatDistance(951432, 1))).toBe('951.4 km');
  expect(plain(formatExactMeters('5526'))).toBe('5,526 m');
  expect(formatDistance(5000)).toBe('5\u00a0km');
});

test('what was rowed is never rounded up, and what is left is never rounded down', () => {
  expect([999600, 999999.5, 5960, 5100].map(meters => plain(formatDistance(meters)))).toEqual(['999 km', '999 km', '5.9 km', '5.1 km']);
  expect([0, 0.4, 12, 999.5, 48600, 48601, 123001].map(meters => plain(formatRemaining(meters)))).toEqual(['0 m', '1 m', '12 m', '1 km', '48.6 km', '48.7 km', '124 km']);
});

test('names read as a sentence, and a long list ends in a count', () => {
  expect([[], ['Amir'], ['Amir', 'Bea'], ['Amir', 'Bea', 'Cam'], ['Amir', 'Bea', 'Cam', 'Dee']].map(names => listNames(names)))
    .toEqual(['', 'Amir', 'Amir and Bea', 'Amir, Bea and Cam', 'Amir, Bea and 2 others']);
  expect(firstName({ name: ' Amir Khan ' })).toBe('Amir');
  expect(firstName({})).toBe('Someone');
  expect([plural(1, 'row'), plural(1200, 'row'), plural(2, 'person', 'people')]).toEqual(['1 row', '1,200 rows', '2 people']);
});

test('scores and goals carry the unit they are measured in', () => {
  expect(plain(formatScore({ type: 'timed_distance' }, { value: 4106.4, display: '4,106m' }))).toBe('4,106 m');
  expect(formatScore({ type: 'fastest_time' }, { value: 497, display: '8:17' })).toBe('8:17');
  expect(plain(formatGoal({ target: 40000, unit: 'm' }, 12800.9))).toBe('12,800 of 40,000 m');
  expect(plain(formatGoal({ target: 10, unit: ' days' }, 6))).toBe('6 of 10 days');
  expect(plain(formatGoal({ target: 5 }, 2))).toBe('2 of 5 rows');
});

test('places are written out while that is short, then numbered', () => {
  expect([1, 3, 10, 11, 12, 13, 21, 22, 23, 24, 101, 111].map(ordinal)).toEqual(['first', 'third', 'tenth', '11th', '12th', '13th', '21st', '22nd', '23rd', '24th', '101st', '111th']);
});
