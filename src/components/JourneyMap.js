import React from 'react';
import { CREW_STOPS } from '../constants/crewJourney';
import { CREW_LAND_PATHS } from '../constants/crewLand';
import { getCrewRoutePath } from '../utils/crewJourney';

const ROUTE = getCrewRoutePath();

// The whole route on a still map, with the boat where it really is. The map that moves is CrewMap.
export default function JourneyMap({ journey, label }) {
  const rowed = getCrewRoutePath([...CREW_STOPS.slice(0, journey.activeIndex + 1), journey.position]);
  const { x, y } = journey.position;
  return <svg className="rc-map" viewBox="0 28 1000 372" role="img" aria-label={label}>
    <g className="rc-map-land">{CREW_LAND_PATHS.map((path, index) => <path key={index} d={path} fillRule="evenodd" />)}</g>
    <path className="rc-map-route" d={ROUTE} vectorEffect="non-scaling-stroke" />
    <path className="rc-map-rowed" d={rowed} vectorEffect="non-scaling-stroke" />
    {CREW_STOPS.slice(0, -1).map(stop => <circle key={stop.id} className="rc-map-stop" cx={stop.x} cy={stop.y} r="4.5" />)}
    <circle className="rc-map-boat" cx={x} cy={y} r="13" />
  </svg>;
}
