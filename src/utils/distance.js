// Distances always carry their unit: meters below one kilometer, then kilometers. The space before the unit doesn't break.
const positive = value => Number.isFinite(Number(value)) && Number(value) > 0 ? Number(value) : 0;
const inUnits = (meters, round, digits) => {
  const step = meters < 1000 ? 1 : digits === undefined ? (meters < 100000 ? 100 : 1000) : 1000 / 10 ** digits;
  const value = round(meters / step) * step;
  return value < 1000 ? `${value.toLocaleString('en-US')}\u00a0m` : `${(value / 1000).toLocaleString('en-US')}\u00a0km`;
};

// What was rowed is never rounded up, and what is left is never rounded down. So the boat isn't "at 1,000 km" while the
// port at 1,000 km is still 400 m ahead, and a last half meter is still "1 m".
export const formatDistance = (meters, digits) => inUnits(positive(meters), Math.floor, digits);
export const formatRemaining = meters => inUnits(positive(meters), Math.ceil);

export const formatExactMeters = meters => `${positive(meters).toLocaleString('en-US')}\u00a0m`;
export const plural = (count, word, many = `${word}s`) => `${count.toLocaleString('en-US')} ${count === 1 ? word : many}`;

// "Sam", "Sam and Priya", "Sam, Priya and 2 others"
export const listNames = (names, shown = 3, others = count => plural(count, 'other')) => {
  if (names.length <= 1) return names[0] || '';
  const visible = names.length > shown ? names.slice(0, shown - 1) : names.slice(0, -1);
  const last = names.length > shown ? others(names.length - visible.length) : names[names.length - 1];
  return `${visible.join(', ')} and ${last}`;
};
export const firstName = user => user?.name?.trim().split(/\s+/)[0] || 'Someone';

// Challenges won by distance show whole meters with their unit; the others bring their own text (a time or a pace).
const WON_BY_DISTANCE = ['timed_distance', 'longest_row', 'most_meters'];
export const formatScore = (challenge, score) => WON_BY_DISTANCE.includes(challenge.type) ? formatExactMeters(Math.round(score.value)) : score.display;
// "6 of 10 days", "12,800 of 40,000 m"
export const formatGoal = (goal, current) => `${Math.floor(current).toLocaleString('en-US')} of ${goal.target.toLocaleString('en-US')}\u00a0${(goal.unit || '').trim() || 'rows'}`;

const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
export const ordinal = place => {
  if (ORDINALS[place - 1]) return ORDINALS[place - 1];
  const [tens, ones] = [place % 100, place % 10];
  return `${place}${tens > 10 && tens < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][ones] || 'th'}`;
};
