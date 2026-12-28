import { BOAT_VIEW, getBoatLine, getCrewBoat } from './crewBoat';

test('the boat fits the number of people rowing', () => {
  expect([1, 2, 3, 4, 5, 8, 11].map(count => getCrewBoat(count).name)).toEqual(['single', 'double', 'quad', 'quad', 'eight', 'eight', 'eight']);
  expect(getCrewBoat(3).seatList.map(seat => seat.taken)).toEqual([true, true, true, false]);
  expect(getCrewBoat(11)).toMatchObject({ rowing: 8, waiting: 3 });
});

test('small boats scull with two oars each and the eight alternates sides', () => {
  expect(getCrewBoat(2).seatList.every(seat => seat.sides.length === 2)).toBe(true);
  expect(getCrewBoat(6).seatList.map(seat => seat.sides.join())).toEqual(Array(4).fill(['port', 'starboard']).flat());
});

test('an empty week leaves an empty eight, and every seat stays inside the hull', () => {
  [undefined, null, NaN, -2, 0].forEach(count => expect(getCrewBoat(count)).toMatchObject({ name: 'eight', rowing: 0, waiting: 0 }));
  for (let count = 0; count < 10; count += 1) {
    const boat = getCrewBoat(count);
    boat.seatList.forEach(seat => expect(Math.abs(seat.x - BOAT_VIEW.width / 2)).toBeLessThan(boat.length / 2 - 20));
  }
});

test('the line under the boat always matches the boat', () => {
  expect(getBoatLine(0)).toContain('at the dock');
  expect(getBoatLine(3)).toBe('Three rowers in a quad, with one seat free.');
  expect(getBoatLine(7)).toBe('7 rowers in an eight, with 1 seat free.');
  expect(getBoatLine(8)).toContain('A full eight.');
  expect(getBoatLine(10)).toBe('A full eight, with 2 more taking turns.');
});
