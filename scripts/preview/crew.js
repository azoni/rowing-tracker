import { ACHIEVEMENTS } from '../../src/constants';

// Thirteen invented people for the preview, about as active as a real small crew. No name, picture or row here
// belongs to a real member. Rows lie on fixed days before "now", and clock.js makes "now" a Sunday morning.
const PEOPLE = [
  // name, machine, days since joining, meters rowed before the recent weeks
  ['Alex Morgan', 'concept2_pm5', 640, 32600], ['Sam Rivera', 'concept2_pm5', 700, 434800], ['Jordan Lee', 'hydrow', 690, 68500],
  ['Priya Shah', 'concept2_pm5', 610, 30200], ['Mateo Cruz', 'waterrower', 560, 41800], ['Noor Haddad', 'concept2_pm5', 420, 26050],
  ['Elin Berg', 'concept2_pm5', 400, 7400], ['Tomas Novak', 'gym_generic', 330, 18250], ['Ruth Okafor', 'hydrow', 300, 9100],
  ['Wes Tanaka', 'concept2_pm5', 210, 4300], ['Dana Fox', 'concept2_pm5', 90, 0], ['Iris Lind', 'hydrow', 40, 0], ['Leo Marsh', 'gym_generic', 12, 0],
];
// Two of them drew their own avatar in the settings; the others show their initial, as members without a photo do.
const AVATARS = {
  2: { head: 'oval', hair: 'curly', hairColor: 'black', eyes: 'normal', mouth: 'grin', skinColor: 'medium', outfit: 'basic', pants: 'shorts', outfitColor: '#6BBBF2' },
  5: { head: 'round', hair: 'bun', hairColor: 'brown', eyes: 'big', mouth: 'smile', skinColor: 'medium', accessory: 'glasses', outfit: 'basic', pants: 'jeans', outfitColor: '#F792BC' },
};
// days ago, person, meters, seconds, kind of row, status, hour
const RECENT = [
  [0, 1, 6204, 1712, 'free_row', 'verified', 7], [0, 0, 2000, 497, 'distance', 'verified', 6], [1, 3, 5000, 1398, 'distance', 'verified', 18],
  [1, 1, 5526, 1596, 'free_row', 'verified', 8], [1, 5, 3150, 920, 'free_row', 'unverified', 20], [2, 0, 4120, 1204, 'free_row', 'verified', 7],
  [2, 6, 7500, 2210, 'timed', 'verified', 19], [2, 2, 4000, 1180, 'interval', 'verified', 12], [3, 1, 8010, 2288, 'free_row', 'verified', 7],
  [3, 7, 2600, 0, 'free_row', 'unverified', 21], [4, 3, 6000, 1710, 'free_row', 'verified', 17], [5, 1, 5019, 1405, 'free_row', 'verified', 7],
  [6, 0, 3000, 842, 'timed', 'verified', 7], [8, 1, 10000, 2890, 'distance', 'verified', 9], [9, 3, 5000, 1420, 'distance', 'pending_review', 18],
  [10, 4, 5200, 1530, 'free_row', 'verified', 10], [12, 1, 6100, 1722, 'free_row', 'verified', 7], [15, 0, 2000, 512, 'distance', 'verified', 7],
  [17, 5, 4800, 1440, 'free_row', 'pending_review', 20], [20, 2, 5000, 1460, 'free_row', 'verified', 12], [24, 8, 2500, 800, 'free_row', 'verified', 16],
  [26, 1, 7400, 2110, 'free_row', 'verified', 7], [31, 9, 1800, 600, 'free_row', 'verified', 13], [36, 7, 3600, 1130, 'free_row', 'verified', 21],
];

// What a normal week looks like. The four weeks before this one repeat it, so the crew's weekly goal means something.
// day of the week, person, meters
const USUAL = [[1, 1, 6100], [3, 1, 5000], [5, 1, 8200], [2, 3, 5000], [6, 3, 6000], [4, 2, 7000], [0, 0, 3000], [4, 0, 4100], [1, 5, 3150], [2, 6, 5000]];

export function bigCrew(now, ownId) {
  const id = index => index === 0 ? ownId : `made-up-${index}`;
  const at = (days, hour, minute = 10) => {
    const date = new Date(now);
    date.setDate(date.getDate() - days);
    date.setHours(hour, minute, 0, 0);
    return (date > now ? new Date(now.getTime() - 60000) : date).toISOString();
  };
  const profiles = Object.fromEntries(PEOPLE.map(([name, defaultMachine, joined], index) => [id(index), {
    id: id(index), name, defaultMachine, createdAt: at(joined, 9), unlockedAchievements: index === 0 ? { first_row: at(300, 8), first_5k: at(280, 8) } : {},
    ...(AVATARS[index] ? { avatar: AVATARS[index] } : {}),
  }]));
  const earlier = PEOPLE.flatMap(([, machineType, , meters], index) => Array.from({ length: Math.ceil(meters / 6000) }, (_, part) => ({
    id: `before-${index}-${part}`, userId: id(index), meters: Math.min(6000, meters - part * 6000), time: Math.round(Math.min(6000, meters - part * 6000) * .288),
    calories: 300, date: at(45 + part * 5 + index, 8), machineType, sessionType: 'free_row', verificationStatus: 'verified',
  })));
  const recent = RECENT.map(([days, person, meters, time, sessionType, verificationStatus, hour], index) => ({
    id: `recent-${index}`, userId: id(person), meters, time: time || null, calories: Math.round(meters / 14), date: at(days, hour), sessionType,
    machineType: PEOPLE[person][1], verificationStatus,
  }));
  const usual = [0, 1, 2, 3].flatMap(week => USUAL.map(([day, person, meters], index) => ({
    id: `usual-${week}-${index}`, userId: id(person), meters, time: Math.round(meters * (.283 + week * .002)), calories: Math.round(meters / 14),
    date: at(7 + week * 7 + day, 17, 20 + index), machineType: PEOPLE[person][1], sessionType: 'free_row', verificationStatus: 'verified',
  })));
  const badge = name => ACHIEVEMENTS.find(item => item.id === name) || ACHIEVEMENTS[0];
  return {
    profiles, rows: [...recent, ...usual, ...earlier],
    milestones: [
      { id: 'made-up-badge', type: 'achievement', userId: id(3), achievements: [badge('first_5k'), ACHIEVEMENTS[4]], achievement: badge('first_5k'), date: at(1, 18, 11) },
      { id: 'made-up-record', type: 'distance_record', userId: id(0), distanceLabel: '2K', time: 497, previousBest: 512, date: at(0, 6, 11) },
      { id: 'made-up-rank', type: 'rank', userId: id(6), rank: { rank: 'Novice Rower', emoji: 'rank_novice', tier: 'bronze' }, date: at(2, 19, 11) },
      { id: 'made-up-join', type: 'join', userId: id(12), date: at(12, 9) },
    ],
    reactions: [['recent-0', 3, '👏'], ['recent-0', 5, '👏'], ['recent-0', 2, '🔥'], ['recent-2', 1, '👏'], ['recent-8', 0, '👏']]
      .map(([targetId, person, emoji], index) => ({ id: `made-up-reaction-${index}`, targetId, userId: id(person), emoji })),
    comments: [{ id: 'made-up-comment', targetId: 'recent-0', userId: id(3), text: 'Third morning in a row! See you at the boathouse.', createdAt: at(0, 7, 30) }],
  };
}
