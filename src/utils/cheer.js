import confetti from 'canvas-confetti';
import { CREW_BLADES } from './crewColor';

// Confetti in the crew's colours, in front of every window. None for people who asked for less motion.
const burst = options => confetti({ colors: CREW_BLADES, zIndex: 300, disableForReducedMotion: true, ...options });

// One salvo from each side while the meters count up; a small one for a row typed in by hand.
export function cheerRow(scale = 1) {
  const particleCount = Math.round(45 * scale);
  burst({ particleCount, angle: 60, spread: 55, origin: { x: 0, y: .7 } });
  burst({ particleCount, angle: 120, spread: 55, origin: { x: 1, y: .7 } });
}

export const cheerRecord = () => burst({ particleCount: 150, spread: 100, origin: { y: .6 }, colors: ['#F2C14E', '#FFE6A3', '#F2F5F1'] });
export const cheerArrival = () => burst({ particleCount: 110, spread: 75, origin: { y: .6 } });
