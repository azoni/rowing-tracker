import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { Simulate } from 'react-dom/test-utils';
import { WORLD_METERS } from '../constants/crewJourney';
import { getCrewJourney } from '../utils/crewJourney';
import JourneyPreview from './JourneyPreview';

let container;
let root;

beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const render = component => act(() => root.render(component));
const preview = () => container.querySelector('.journey-preview');
const boatPosition = () => container.querySelector('.journey-preview-boat').getAttribute('transform')
  .match(/translate\(([-\d.]+) ([-\d.]+)\)/).slice(1).map(Number);

test('the preview agrees with the full map on crew position, world progress, and the next leg', () => {
  const journey = getCrewJourney(675000);
  render(<JourneyPreview totalMeters={675000} />);
  expect(preview().getAttribute('aria-label')).toContain('675 km rowed together');
  expect(preview().getAttribute('aria-label')).toContain('1.7 percent around the world');
  expect(preview().getAttribute('aria-label')).toContain('Next stop: San Francisco, 325 km away');
  const [x, y] = boatPosition();
  expect(x).toBeCloseTo(journey.position.x);
  expect(y).toBeCloseTo(journey.position.y);
  const destination = container.querySelector('.journey-preview-destination');
  expect(Number(destination.getAttribute('cx'))).toBeCloseTo(journey.next.x);
  expect(Number(destination.getAttribute('cy'))).toBeCloseTo(journey.next.y);
  expect(parseFloat(container.querySelector('.journey-preview-track > span').style.width)).toBeCloseTo(journey.progressPct);
});

test('zero and unavailable totals start at Seattle without an invalid distance or misleading completion', () => {
  [0, undefined, NaN].forEach(totalMeters => {
    render(<JourneyPreview totalMeters={totalMeters} />);
    expect(preview().getAttribute('aria-label')).toContain('0 km rowed together, 0.0 percent');
    expect(preview().getAttribute('aria-label')).toContain('Next stop: Portland, 350 km away');
    expect(boatPosition()).toEqual([getCrewJourney(0).position.x, getCrewJourney(0).position.y]);
    expect(preview().textContent).not.toMatch(/NaN|Infinity|complete/i);
  });
});

test('finishing the world tour caps progress while retaining additional crew distance', () => {
  [WORLD_METERS, WORLD_METERS + 125000].forEach(totalMeters => {
    render(<JourneyPreview totalMeters={totalMeters} />);
    const distance = (totalMeters / 1000).toLocaleString();
    expect(preview().getAttribute('aria-label')).toContain(`${distance} km rowed together, 100.0 percent`);
    expect(preview().getAttribute('aria-label')).toContain('World tour complete. The crew is back in Seattle');
    expect(container.querySelector('.journey-preview-destination')).toBeNull();
    expect(container.querySelector('.journey-preview-track > span').style.width).toBe('100%');
    expect(boatPosition()).toEqual([getCrewJourney(WORLD_METERS).position.x, getCrewJourney(WORLD_METERS).position.y]);
    expect(preview().textContent).not.toContain('away');
  });
});

test('live checkpoint crossings update the destination and opening the map uses the supplied action', () => {
  const onOpen = jest.fn();
  render(<JourneyPreview totalMeters={999999} onOpen={onOpen} />);
  expect(preview().getAttribute('aria-label')).toContain('Next stop: San Francisco');
  render(<JourneyPreview totalMeters={1000000} onOpen={onOpen} />);
  expect(preview().getAttribute('aria-label')).toContain('Next stop: Los Angeles, 500 km away');
  expect(onOpen).not.toHaveBeenCalled();
  act(() => Simulate.click(preview()));
  expect(onOpen).toHaveBeenCalledTimes(1);
});

test('tiny progress and the last few meters remain distinguishable from zero or arrival', () => {
  render(<JourneyPreview totalMeters={100} />);
  expect(preview().getAttribute('aria-label')).toContain('less than 0.1 percent');
  render(<JourneyPreview totalMeters={349999} />);
  expect(preview().getAttribute('aria-label')).toContain('Next stop: Portland, less than 0.1 km away');
  expect(preview().getAttribute('aria-label')).not.toContain('complete');
});
