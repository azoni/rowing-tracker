import React from 'react';
import { WORLD_METERS } from '../constants/crewJourney';
import { createScreen } from '../testing/screen';
import { getCrewJourney } from '../utils/crewJourney';
import WorldJourneyHero from './WorldJourneyHero';

let screen;
beforeEach(() => { screen = createScreen(); });
afterEach(() => screen.remove());
const render = (totalMeters, extra = {}) => screen.render(<WorldJourneyHero totalMeters={totalMeters} onOpen={jest.fn()} {...extra} />);
const headline = () => screen.text('h2');
const leg = () => screen.find('[role="progressbar"]');
const rower = (id, name) => ({ id, user: { id, name } });

test('the headline, the leg and the share of the world agree with the full map', () => {
  render(675000);
  const journey = getCrewJourney(675000);
  expect(headline()).toBe('We’ve rowed 675 km. San Francisco is 325 km ahead.');
  expect(screen.text('.rc-leg')).toBe('PortlandSan Francisco');
  expect(leg().getAttribute('aria-label')).toBe('From Portland to San Francisco');
  expect(Number(leg().getAttribute('aria-valuenow'))).toBe(Math.floor(journey.legProgress * 100));
  expect(leg().getAttribute('aria-valuetext')).toMatch(/^325\skm to go$/);
  expect(parseFloat(leg().firstElementChild.style.width)).toBeCloseTo(journey.legProgress * 100);
  expect(screen.text('.rc-journey-world')).toBe('1.7% of the way around the world, 40,075 km in all.');
});

test('a small start is more than nothing, and a last meter is not an arrival', () => {
  render(100);
  expect(headline()).toBe('We’ve rowed 100 m. Portland is 350 km ahead.');
  expect(screen.text()).toContain('Less than 0.1% of the way around the world');
  render(999999.5);
  expect(headline()).toBe('We’ve rowed 999 km. San Francisco is 1 m ahead.');
  render(WORLD_METERS - 1);
  expect(headline()).toBe('We’ve rowed 40,074 km. Seattle is 1 m ahead.');
  expect(screen.text()).toContain('More than 99.9% of the way around the world');
});

test('totals that make no sense start in Seattle', () => {
  [undefined, null, NaN, Infinity, -500].forEach(total => {
    render(total);
    expect(headline()).toBe('The boat is in Seattle. Portland is 350 km ahead.');
    expect(screen.text('.rc-journey-world')).toBe('It’s 40,075 km around the world and back to Seattle.');
    expect(leg().getAttribute('aria-valuenow')).toBe('0');
    expect(screen.text()).not.toMatch(/NaN|Infinity/);
  });
});

test('a finished world tour keeps its extra distance and has no next leg', () => {
  render(WORLD_METERS + 125000);
  expect(headline()).toBe('We’ve rowed 40,200 km. That’s all the way around the world, and home to Seattle.');
  expect(leg()).toBeNull();
  expect(screen.text('.rc-journey-world')).toContain('100.0% of the way');
});

test('reaching a port moves on to the next one, and only the button opens the map', () => {
  const onOpen = jest.fn();
  render(999999, { onOpen });
  expect(headline()).toContain('San Francisco is 1 m ahead.');
  render(1000000, { onOpen });
  expect(headline()).toBe('We’ve rowed 1,000 km. Los Angeles is 500 km ahead.');
  expect(onOpen).not.toHaveBeenCalled();
  screen.click('Open the map');
  expect(onOpen).toHaveBeenCalledTimes(1);
});

test('the boat says in words who is in it this week, and that there is a seat for you', () => {
  const onCrew = jest.fn();
  render(5000, { rowers: [rower('a', 'Amir Khan'), rower('b', 'Bea Lund'), rower('c', 'Cam'), rower('d', 'Dee')], seatFree: true, onCrew });
  const boat = screen.find('[role="img"]');
  expect(boat.getAttribute('aria-label')).toBe('Amir, Bea and 2 others are in the boat this week.');
  expect(screen.all('.rc-oar')).toHaveLength(8);
  expect(screen.text('.rc-journey-foot p')).toContain('Amir, Bea and 2 others are in the boat this week. Your seat is free.');
  screen.click('See the crew');
  expect(onCrew).toHaveBeenCalledTimes(1);
  render(5000, { rowers: [rower('a', 'Amir Khan')] });
  expect(screen.text('.rc-journey-foot p')).toBe('Amir is in the boat this week.');
  render(5000);
  expect(screen.find('[role="img"]').getAttribute('aria-label')).toBe('No one has rowed yet this week. The first row gets the boat moving.');
  expect(screen.all('.rc-oar')).toHaveLength(0);
});
