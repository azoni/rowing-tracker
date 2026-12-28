import { BLADE_PATTERNS, CREW_BLADES, getCrewBlade, getCrewColor, registerCrew } from './crewColor';

const crew = count => Object.fromEntries(Array.from({ length: count }, (_, i) =>
  [`member-${i}`, { name: `Member ${i}`, createdAt: new Date(2026, 0, 1 + i).toISOString() }]));
const name = blade => `${blade.color} ${blade.pattern}`;
afterEach(() => registerCrew({}));

test('the first 32 members all have a different blade', () => {
  const users = crew(32);
  registerCrew(users);
  expect(new Set(Object.keys(users).map(id => name(getCrewBlade({ id })))).size).toBe(32);
  expect(getCrewBlade({ id: 'member-0' })).toEqual({ color: CREW_BLADES[0], pattern: BLADE_PATTERNS[0] });
});

test('a new member never changes anyone else’s blade, even before their join date is saved', () => {
  registerCrew(crew(9));
  const before = Object.keys(crew(9)).map(id => name(getCrewBlade({ id })));
  registerCrew({ 'a-new-member': { name: 'New', createdAt: null }, ...crew(9) });
  expect(Object.keys(crew(9)).map(id => name(getCrewBlade({ id })))).toEqual(before);
  expect(before).not.toContain(name(getCrewBlade({ id: 'a-new-member' })));
});

test('join dates decide, whether saved as text or as a database timestamp', () => {
  registerCrew({ late: { createdAt: { toDate: () => new Date(2026, 5, 1) } }, early: { createdAt: '2026-01-01T10:00:00.000Z' } });
  expect(getCrewColor({ id: 'early' })).toBe(CREW_BLADES[0]);
  expect(getCrewColor({ id: 'late' })).toBe(CREW_BLADES[1]);
});

test('someone outside the list keeps one blade everywhere, and missing people do not break anything', () => {
  expect(getCrewBlade({ id: 'crew-2', name: 'Sam' })).toEqual(getCrewBlade({ uid: 'crew-2' }));
  expect(CREW_BLADES).toContain(getCrewColor({ name: 'Jordan Lee' }));
  [null, undefined, {}, { id: { nested: true } }].forEach(user => expect(getCrewColor(user)).toBe(CREW_BLADES[0]));
});
