// The boat fits the week. One to four people scull with two oars each; five or more sit in an eight with one oar each,
// on alternating sides. Lengths follow the real ones (8, 10, 13 and 17 meters).
const BOATS = [
  { name: 'single', seats: 1, sculls: true, length: 176 },
  { name: 'double', seats: 2, sculls: true, length: 216 },
  { name: 'quad', seats: 4, sculls: true, length: 280 },
  { name: 'eight', seats: 8, sculls: false, length: 344 },
];
const SEAT_GAP = { single: 0, double: 44, quad: 42, eight: 31 };

// Everything is drawn in a 360 x 132 view, bow to the right. Seat 0 is the stroke seat, nearest the stern.
export const BOAT_VIEW = { width: 360, height: 132, middle: 66 };

export function getCrewBoat(rowers) {
  const count = Math.max(0, Math.floor(Number(rowers) || 0));
  // An empty boat is the eight, waiting at the dock for everyone.
  const boat = (count > 0 && BOATS.find(item => count <= item.seats)) || BOATS[3];
  const gap = SEAT_GAP[boat.name];
  return {
    ...boat,
    rowing: Math.min(count, boat.seats),
    waiting: Math.max(0, count - boat.seats),
    seatList: Array.from({ length: boat.seats }, (_, index) => ({
      index, x: BOAT_VIEW.width / 2 + (index - (boat.seats - 1) / 2) * gap,
      sides: boat.sculls ? ['port', 'starboard'] : [index % 2 ? 'starboard' : 'port'],
      taken: index < count,
    })),
  };
}

// What the week's boat needs next, said the way a crew would say it.
export function getBoatLine(rowers) {
  const { name, rowing, seats, waiting } = getCrewBoat(rowers);
  const free = seats - rowing;
  if (rowing === 0) return 'The boat is at the dock. The first row this week gets it moving.';
  if (name === 'single') return 'One rower, so it’s a single. One more makes it a double.';
  if (name === 'double') return 'Two rowers, so it’s a double. Two more make it a quad.';
  if (name === 'quad') return free ? 'Three rowers in a quad, with one seat free.' : 'A full quad. One more and it’s an eight.';
  if (free) return `${rowing} rowers in an eight, with ${free} ${free === 1 ? 'seat' : 'seats'} free.`;
  return waiting ? `A full eight, with ${waiting} more taking turns.` : 'A full eight. Everyone pulls.';
}
