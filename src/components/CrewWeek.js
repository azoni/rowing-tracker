import React from 'react';
import { useApp } from '../context/AppContext';
import { getBoatLine } from '../utils/crewBoat';
import { getWaitingRows } from '../utils/crewFeed';
import { firstName, formatDistance, plural } from '../utils/distance';
import AvatarOrPhoto from './Avatar';
import Blade, { CrewAvatar } from './Blade';
import { CrewGoal, CrewSpotlight, useCrewPulse } from './CrewPulse';
import './CrewWeek.css';

const lastRowed = (time, now) => {
  if (!time) return '';
  const date = new Date(time);
  return `Last rowed ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(date.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}) })}`;
};

// Who is in the crew this week: the ones rowing sit in the boat, the others wait on the dock.
export default function CrewWeek() {
  const { currentUser, entries, getWeeklyLeaderboard: rowing = [], getLeaderboard: everyone = [],
    setShowUserProfileModal, setShowLogModal, handleSignIn } = useApp();
  const pulse = useCrewPulse();
  const now = new Date();
  const aboard = new Set(rowing.map(rower => rower.id));
  const ashore = everyone.filter(rower => !aboard.has(rower.id));
  const dock = ashore.filter(rower => rower.totalMeters > 0).sort((a, b) => b.latest - a.latest);
  const newcomers = ashore.filter(rower => !(rower.totalMeters > 0));
  // Someone whose row still has to be approved did row, so the dock says that instead of an older date.
  const waiting = getWaitingRows(entries).filter(row => new Date(row.date) >= pulse.start);
  const dockLine = rower => {
    const count = waiting.filter(row => row.userId === rower.id).length;
    return count ? `${plural(count, 'row')} waiting for approval` : lastRowed(rower.latest, now);
  };
  const furthest = rowing[0]?.weeklyMeters || 1;
  const you = everyone.find(rower => rower.id === currentUser?.uid);
  const seatFree = !currentUser || !aboard.has(currentUser.uid);

  return <div className="rc-week">
    <CrewGoal pulse={pulse} />
    <section className="rc-roster" aria-labelledby="roster-title">
      <div className="rc-section-head"><h3 id="roster-title">In the boat</h3></div>
      <p className="rc-roster-line">{getBoatLine(rowing.length)}</p>
      <ol className="rc-shell">
        {rowing.map(rower => {
          const own = rower.id === currentUser?.uid;
          const name = rower.name || 'A crew member';
          const rows = plural(rower.weeklySessions, 'row');
          return <li key={rower.id} style={{ '--pull': Math.max(.03, rower.weeklyMeters / furthest) }}>
            <button type="button" onClick={() => setShowUserProfileModal(rower.profile || rower)} aria-label={`View ${name} profile, ${formatDistance(rower.weeklyMeters)} in ${rows} this week`}>
              <span className="rc-shell-seat"><AvatarOrPhoto user={rower} size={38} /></span>
              <span className="rc-shell-name">{own ? 'You' : name}</span>
              <span className="rc-shell-distance"><strong>{formatDistance(rower.weeklyMeters)}</strong> in {rows}</span>
              <span className="rc-shell-oar" aria-hidden="true"><span /><Blade user={rower} /></span>
            </button>
          </li>;
        })}
        {seatFree && <li className="is-free">
          <span className="rc-shell-seat">{you && <AvatarOrPhoto user={you} size={38} />}</span>
          <span className="rc-shell-invite">{you ? 'Your seat is free this week.' : 'This seat could be yours.'}</span>
          <button type="button" className="rc-btn is-small" onClick={currentUser ? () => setShowLogModal(true) : handleSignIn}>{currentUser ? 'Log a row' : 'Join the crew'}</button>
        </li>}
      </ol>
    </section>
    <div className="rc-week-side">
      {dock.length > 0 && <section className="rc-dock" aria-labelledby="dock-title">
        <div className="rc-section-head"><h3 id="dock-title">On the dock</h3><p>{plural(dock.length, 'rower')} not out yet this week</p></div>
        <ul>{dock.map(rower => <li key={rower.id}><button type="button" onClick={() => setShowUserProfileModal(rower.profile || rower)}>
          <CrewAvatar user={rower} size={36} /><span className="rc-dock-name">{rower.name || 'A crew member'}{rower.id === currentUser?.uid && ' (you)'}<small>{dockLine(rower)}</small></span>
          <span className="rc-dock-total">{formatDistance(rower.totalMeters)}<small>in all</small></span></button></li>)}</ul>
      </section>}
      {newcomers.length > 0 && <details className="rc-newcomers">
        <summary>{plural(newcomers.length, 'member')} {newcomers.length === 1 ? 'hasn’t' : 'haven’t'} logged a first row yet</summary>
        <ul>{newcomers.map(rower => <li key={rower.id}><button type="button" onClick={() => setShowUserProfileModal(rower.profile || rower)}>
          <CrewAvatar user={rower} size={32} />{firstName(rower)}</button></li>)}</ul>
      </details>}
      <CrewSpotlight rows={pulse.rows} />
    </div>
  </div>;
}
