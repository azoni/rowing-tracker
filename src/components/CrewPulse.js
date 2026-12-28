import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { getCrewPulse, getCrewSpotlights } from '../utils/crewPulse';
import { formatDistance, formatRemaining, plural } from '../utils/distance';
import FeedStory from './FeedStory';
import './CrewPulse.css';

const KUDOS = '👏';
const day = date => date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

// The distance the crew is trying to row together this week.
export function CrewGoal({ pulse }) {
  const lastDay = new Date(pulse.end);
  lastDay.setDate(lastDay.getDate() - 1);
  const [done, goal] = [formatDistance(pulse.meters), formatDistance(pulse.target)];
  const until = lastDay.toDateString() === new Date().toDateString() ? 'today' : 'by Sunday';
  return <section className="rc-goal" aria-labelledby="goal-title">
    <h3 id="goal-title"><strong>{done}</strong> of {goal} this week</h3>
    <div className="rc-goal-track" role="progressbar" aria-label="This week’s crew goal" aria-valuemin={0} aria-valuemax={pulse.target}
      aria-valuenow={Math.min(pulse.meters, pulse.target)} aria-valuetext={`${done} of ${goal}`}><span style={{ width: `${pulse.percent}%` }} /></div>
    <p>{pulse.complete ? `Goal reached together${pulse.meters > pulse.target ? `, plus ${formatDistance(pulse.meters - pulse.target)} extra` : ''}.`
      : pulse.meters > 0 ? `${formatRemaining(pulse.remaining)} to go ${until}.` : 'A fresh week. The first row gets the boat moving.'}
    {pulse.currentUserMeters > 0 && ` You rowed ${formatDistance(pulse.currentUserMeters)} of it.`}</p>
    <details>
      <summary>How this goal works</summary>
      <p>{pulse.hasHistory
        ? `Over the last four full weeks the crew averaged ${formatDistance(pulse.weeklyAverage)}. The goal adds 10%, rounds up to the next kilometer, and stays put all week.`
        : 'There are no rows in the last four full weeks, so the crew starts with a shared 5 km goal.'} This week runs from Monday, {day(pulse.start)} to Sunday, {day(lastDay)}, in your local time. Photo rows and rows entered by hand count. Rows waiting for approval count once they are approved.</p>
    </details>
  </section>;
}

// One recent row per teammate, the least cheered first.
export function CrewSpotlight({ rows }) {
  const { users, currentUser, getReactionCounts, hasUserReacted, toggleReaction, setShowUserProfileModal } = useApp();
  const [spotlightId, setSpotlightId] = useState(null);
  const [saving, setSaving] = useState(false);
  const spotlights = getCrewSpotlights(rows, currentUser?.uid, getReactionCounts, new Date());
  const row = spotlights.find(item => item.id === spotlightId) || spotlights[0];
  if (!currentUser || !row) return null;
  const user = { ...users[row.userId], id: row.userId };
  const name = user.name || 'A crew member';
  const cheered = hasUserReacted(row.id, KUDOS);
  const cheer = async () => {
    if (saving) return;
    setSpotlightId(row.id);
    setSaving(true);
    try { await toggleReaction(row.id, KUDOS); } finally { setSaving(false); }
  };
  return <section className="rc-spotlight" aria-labelledby="spotlight-title">
    <div className="rc-section-head"><h3 id="spotlight-title">Cheer someone on</h3>
      {spotlights.length > 1 && <button type="button" className="rc-link" disabled={saving}
        onClick={() => setSpotlightId(spotlights[(spotlights.indexOf(row) + 1) % spotlights.length].id)}>Next row</button>}</div>
    <div className="rc-spotlight-row">
      <FeedStory item={{ ...row, type: 'row', user }} brief onProfile={setShowUserProfileModal}>
        <p className="rc-spotlight-note">{row.reactionCount === 0 ? 'Nobody has cheered this row yet.' : `${plural(row.reactionCount, 'reaction')} so far.`}</p>
      </FeedStory>
      <button type="button" className="rc-kudos" aria-pressed={cheered} disabled={saving}
        aria-label={`${cheered ? 'Remove kudos from' : 'Give kudos to'} ${name}’s row`} onClick={cheer}>
        <span aria-hidden="true">{KUDOS}</span>{saving ? 'Saving…' : cheered ? 'Undo' : 'Kudos'}</button>
    </div>
  </section>;
}

export const useCrewPulse = () => {
  const { entries, users, currentUser, selectedGroupId, getSelectedGroup } = useApp();
  return getCrewPulse({ entries, users, memberIds: selectedGroupId ? getSelectedGroup()?.memberIds || [] : null,
    currentUserId: currentUser?.uid, now: new Date() });
};
