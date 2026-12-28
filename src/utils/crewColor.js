// Rowing clubs paint their oar blades so a crew can be told apart from the far bank. Here every member has their own:
// one of eight paints in one of four patterns. Blades are handed out in the order people joined, so the first 32
// members never share one, nobody's blade changes when someone new joins, and nothing has to be stored.
export const CREW_BLADES = [
  '#F0705A', // coral
  '#6BBBF2', // sky
  '#F5BE45', // saffron
  '#B39AF8', // violet
  '#B4D955', // lime
  '#F792BC', // pink
  '#45C9B5', // teal
  '#F2F5F1', // chalk
];
export const BLADE_PATTERNS = ['solid', 'tip', 'halves', 'chevron'];

const BLADE_COUNT = CREW_BLADES.length * BLADE_PATTERNS.length;
let places = new Map();

const memberKey = user => {
  if (!user || typeof user !== 'object') return '';
  const key = user.id ?? user.uid ?? user.userId ?? user.name ?? '';
  return typeof key === 'string' || typeof key === 'number' ? String(key) : '';
};
// Someone who is just signing up has no saved date yet, so they go last instead of moving everyone along.
const joinedAt = user => {
  const value = user?.createdAt;
  const time = (value?.toDate ? value.toDate() : new Date(value ?? NaN)).getTime();
  return Number.isFinite(time) ? time : Infinity;
};
const compare = (a, b) => a === b ? 0 : a < b ? -1 : 1;

export function registerCrew(users) {
  places = new Map(Object.keys(users || {})
    .sort((a, b) => compare(joinedAt(users[a]), joinedAt(users[b])) || compare(a, b))
    .map((id, index) => [id, index]));
}

export function getCrewBlade(user) {
  const key = memberKey(user);
  let place = places.get(key);
  if (place === undefined) {
    // Not in the crew list (yet): the same id still always gives the same blade.
    place = 0;
    for (let i = 0; i < key.length; i += 1) place = (place * 31 + key.charCodeAt(i)) >>> 0;
  }
  place %= BLADE_COUNT;
  return {
    color: CREW_BLADES[place % CREW_BLADES.length],
    pattern: BLADE_PATTERNS[Math.floor(place / CREW_BLADES.length)],
  };
}

export const getCrewColor = user => getCrewBlade(user).color;
