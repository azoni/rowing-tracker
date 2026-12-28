import React from 'react';
import { useApp } from '../context/AppContext';
import { ACHIEVEMENTS } from '../constants';
import { getCrewJourney } from '../utils/crewJourney';
import { formatDistance, formatRemaining, plural } from '../utils/distance';
import BadgeArtwork from './BadgeArtwork';
import CrewBoat from './CrewBoat';
import JourneyMap from './JourneyMap';
import { JourneyLeg } from './WorldJourneyHero';
import './FrontPage.css';

const STEPS = [
  ['Row', 'Any rowing machine, any distance from 100 meters up.'],
  ['Take a photo of the monitor', 'The app reads the distance and time for you. Typing them in works too.'],
  ['The boat moves', 'Your meters join everyone else’s, and the crew gets to cheer.'],
];
const MEDALS = ['distance', 'streaks', 'pace', 'milestones'];

// What someone sees before they sign in. It shows how the crew is doing, without names or pictures.
export default function FrontPage() {
  const { totalMeters, getLeaderboard = [], getWeeklyLeaderboard: thisWeek = [], setActiveTab, handleSignIn } = useApp();
  const journey = getCrewJourney(totalMeters);
  const crew = getLeaderboard.filter(rower => rower.totalMeters > 0);
  const weekMeters = thisWeek.reduce((sum, rower) => sum + rower.weeklyMeters, 0);
  const next = journey.next?.label.replace(' · Home', '');
  const where = next ? `${next} is ${formatRemaining(journey.remainingOnLeg)} ahead.` : 'They made it all the way home to Seattle.';
  const week = thisWeek.length ? `This week ${thisWeek.length === 1 ? 'one of them has' : `${thisWeek.length} of them have`} rowed ${formatDistance(weekMeters)}.`
    : 'No one has rowed yet this week. Yours could be the row that gets the boat moving.';
  const boat = crew.length ? `${plural(crew.length, 'person', 'people')}, one boat` : 'One boat, waiting for its first rower';
  const go = tab => { setActiveTab(tab); window.scrollTo({ top: 0, behavior: 'instant' }); };

  return <div className="rc-front">
    <section className="rc-front-lead" aria-labelledby="front-title">
      <div>
        <h2 id="front-title">We’re rowing around the world on machines that don’t move.</h2>
        <p>Row Crew is a small group of people with rowing machines. Every row anyone logs moves one shared boat along a 40,075 km route.
          So far that’s {formatDistance(journey.totalMeters)}. {where}</p>
        <div className="rc-front-actions">
          <button type="button" className="rc-btn" onClick={handleSignIn}>Join the crew</button>
          <button type="button" className="rc-btn is-quiet" onClick={() => go('feed')}>See what they’re up to</button>
        </div>
        <p className="rc-fine">You sign in with Google. It’s free.</p>
      </div>
      <div className="rc-front-map">
        <JourneyMap journey={journey} label={`Map of the route around the world. The boat has gone ${formatDistance(journey.totalMeters)}. ${where}`} />
        <JourneyLeg journey={journey} />
      </div>
    </section>

    <section aria-labelledby="front-how">
      <h3 id="front-how">How it works</h3>
      <ol className="rc-steps">{STEPS.map(([title, text]) => <li key={title}><strong>{title}</strong><p>{text}</p></li>)}</ol>
    </section>

    <section className="rc-front-week" aria-labelledby="front-week">
      <div><h3 id="front-week">{boat}</h3><p>Everyone rows on their own machine, whenever it suits them, and has their own painted blade in the boat. {week}</p>
        <button type="button" className="rc-link" onClick={() => go('leaderboard')}>Meet the crew</button></div>
      <CrewBoat faces={false} rowers={crew.map(user => ({ id: user.id, user }))} label={`${boat}, seen from above`} />
    </section>

    <section className="rc-front-badges" aria-labelledby="front-badges">
      <div className="rc-medals" aria-hidden="true">{MEDALS.map(category => <BadgeArtwork key={category} size={92} achievement={{ category }} />)}</div>
      <div><h3 id="front-badges">{plural(ACHIEVEMENTS.length, 'badge')} to earn along the way</h3>
        <p>The first one comes with your first row. The last ones take a while.</p>
        <button type="button" className="rc-link" onClick={() => go('more')}>Look at the badges</button></div>
    </section>

    <section className="rc-front-end"><p>There’s a seat free.</p><button type="button" className="rc-btn" onClick={handleSignIn}>Join the crew</button></section>
  </div>;
}
