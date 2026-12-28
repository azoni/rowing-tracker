import React from 'react';
import CrewBoat from './CrewBoat';
import CrewIcon from './CrewIcons';
import { getCrewJourney } from '../utils/crewJourney';
import { firstName, formatDistance, formatRemaining, listNames } from '../utils/distance';
import './WorldJourneyHero.css';

const port = stop => stop.label.replace(' · Home', '');
const worldShare = value => value > 0 && value < 0.1 ? 'Less than 0.1' : value > 99.9 && value < 100 ? 'More than 99.9' : value.toFixed(1);

// The stretch between the last port and the next one. The boat's distance and the map use the same numbers.
export function JourneyLeg({ journey }) {
  const [from, to] = [port(journey.previous), journey.next ? port(journey.next) : null];
  if (!to) return null;
  const share = Math.min(100, Math.max(0, journey.legProgress * 100));
  return <div className="rc-leg">
    <span>{from}</span>
    <span className="rc-leg-track" role="progressbar" aria-label={`From ${from} to ${to}`} aria-valuemin={0} aria-valuemax={100}
      aria-valuenow={Math.floor(share)} aria-valuetext={`${formatRemaining(journey.remainingOnLeg)} to go`}><span style={{ width: `${share}%` }} /></span>
    <span>{to}</span>
  </div>;
}

export function JourneyHeadline({ journey }) {
  return <>
    <span>{journey.totalMeters > 0 ? `We’ve rowed ${formatDistance(journey.totalMeters)}.` : 'The boat is in Seattle.'}</span>{' '}
    <span className="rc-journey-ahead">{journey.next
      ? `${port(journey.next)} is ${formatRemaining(journey.remainingOnLeg)} ahead.`
      : 'That’s all the way around the world, and home to Seattle.'}</span>
  </>;
}

// rowers: this week's rowers, [{ id, user }], the furthest first. seatFree: the person looking isn't one of them yet.
export default function WorldJourneyHero({ totalMeters, rowers = [], seatFree = false, onOpen, onCrew }) {
  const journey = getCrewJourney(totalMeters);
  const names = listNames(rowers.map(rower => firstName(rower.user)));
  const inBoat = rowers.length ? `${names} ${rowers.length === 1 ? 'is' : 'are'} in the boat this week.` : 'No one has rowed yet this week. The first row gets the boat moving.';

  return <section className="rc-journey" aria-labelledby="journey-title">
    <h2 id="journey-title"><JourneyHeadline journey={journey} /></h2>
    <CrewBoat rowers={rowers} label={inBoat} />
    <div className="rc-journey-facts">
      <JourneyLeg journey={journey} />
      <p className="rc-journey-world">{journey.totalMeters > 0 ? <>{worldShare(journey.progressPct)}% of the way around the world, 40,075&nbsp;km in all.</>
        : <>It’s 40,075&nbsp;km around the world and back to Seattle.</>}</p>
      <div className="rc-journey-foot">
        <p>{inBoat} {rowers.length > 0 && seatFree && 'Your seat is free. '}{onCrew && <button type="button" className="rc-link" onClick={onCrew}>See the crew</button>}</p>
        <button type="button" className="rc-btn is-quiet" onClick={onOpen}><CrewIcon name="map" size={20} />Open the map</button>
      </div>
    </div>
  </section>;
}
