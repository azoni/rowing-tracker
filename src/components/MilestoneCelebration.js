import React, { useEffect, useMemo } from 'react';
import confetti from 'canvas-confetti';
import { useApp } from '../context/AppContext';
import { getNextMilestone } from '../constants';
import { CREW_BLADES } from '../utils/crewColor';
import { formatDistance, formatRemaining, plural } from '../utils/distance';
import { getMilestoneLeg } from '../utils/milestoneLeg';
import useDialog from '../utils/useDialog';
import { CrewAvatar } from './Blade';
import CrewBoat from './CrewBoat';
import './MilestoneCelebration.css';

const place = milestone => milestone.checkpoint?.split(',')[0];

// Opens the moment the crew's shared total passes a mark, for everyone who has the app open.
export default function MilestoneCelebration() {
  const { recentMilestone: milestone, setRecentMilestone, entries, users, totalMeters } = useApp();
  const leg = useMemo(() => milestone && getMilestoneLeg({ entries, users, milestone }), [milestone, entries, users]);
  const next = getNextMilestone(totalMeters);
  const close = () => setRecentMilestone(null);
  const dialog = useDialog(Boolean(milestone), close);

  useEffect(() => {
    if (milestone) confetti({ particleCount: 110, spread: 75, origin: { y: .6 }, colors: CREW_BLADES, disableForReducedMotion: true });
  }, [milestone]);

  if (!milestone) return null;
  return <div className="modal-overlay" onClick={close}>
    <div className="modal rc-reached" ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="reached-title" onClick={event => event.stopPropagation()}>
      <CrewBoat rowers={leg.rowers} label={`The boat, with ${plural(leg.rowers.length, 'rower')} who got it here`} />
      <h2 id="reached-title">{place(milestone) ? `We reached ${place(milestone)}.` : `We rowed ${/^\d/.test(milestone.label) ? milestone.label : `a ${milestone.label.toLowerCase()}`}.`}</h2>
      <p>{place(milestone) ? `${milestone.label}, rowed together. ` : ''}{milestone.comparison}</p>
      {leg.rowers.length > 0 && <>
        <h3>The last {formatDistance(leg.meters)}{leg.duration && ` took ${leg.duration}`}</h3>
        <ol className="rc-reached-list">{leg.rowers.slice(0, 3).map(rower => <li key={rower.id}>
          <CrewAvatar user={{ ...rower.user, id: rower.id }} size={38} /><span>{rower.user.name}</span><span><strong>{formatDistance(rower.meters)}</strong><small>{plural(rower.rows, 'row')}</small></span></li>)}</ol>
      </>}
      {next && <p className="rc-reached-next">Next: {place(next) || next.label}, {formatRemaining(next.meters - totalMeters)} to go.</p>}
      <button type="button" className="rc-btn is-wide" onClick={close}>Keep rowing</button>
    </div>
  </div>;
}
