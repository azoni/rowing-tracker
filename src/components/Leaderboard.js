import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { ACHIEVEMENTS, STANDARD_DISTANCES } from '../constants';
import { formatRecordTime } from '../utils/leaderboardStats';
import { formatDistance, formatExactMeters, plural } from '../utils/distance';
import { getCrewColor } from '../utils/crewColor';
import { CrewAvatar } from './Blade';
import CrewIcon from './CrewIcons';
import CrewWeek from './CrewWeek';
import GroupDetails from './GroupDetails';
import './Leaderboard.css';

const VIEWS = [['weekly', 'This week'], ['alltime', 'All time'], ['streak', 'Streaks'], ['achievements', 'Badges'], ['records', 'Records']];
const NOTES = {
  alltime: 'Everyone’s counted rows since they joined.',
  streak: 'Days rowed in a row. A streak is alive if it includes today or yesterday.',
  achievements: 'Badges stay yours once you’ve earned them.',
  records: 'Best times for the same distance, machine and kind of row, read from the photo.',
};
const EMPTY = {
  alltime: ['The crew is just getting started.', 'The first counted row will appear here.'],
  streak: ['Every streak starts with one row.', 'Current and longest streaks will appear here.'],
  achievements: ['No badges yet.', 'The first row usually earns one.'],
  records: ['No times to compare at this distance yet.', 'A record needs a photo, an exact distance, a time and a known machine.'],
};
const shortDate = value => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

// Who moved the boat: the whole distance, split by blade colour.
function Shares({ rowers }) {
  const total = rowers.reduce((sum, rower) => sum + rower.totalMeters, 0);
  if (!total) return null;
  return <div className="rc-shares" aria-hidden="true">{rowers.filter(rower => rower.totalMeters > 0).map(rower =>
    <span key={rower.id} style={{ flexGrow: rower.totalMeters, background: getCrewColor(rower) }} />)}</div>;
}

const describe = (view, row) => {
  if (view === 'records') return { value: formatRecordTime(row.time), unit: `${formatRecordTime(row.pace)} per 500 m`, detail: shortDate(row.date) };
  if (view === 'streak') return { value: plural(row.streak, 'day'), unit: 'now', detail: `Longest: ${plural(row.longestStreak, 'day')}` };
  if (view === 'achievements') return { value: row.achievementCount, unit: `of ${ACHIEVEMENTS.length} badges`, detail: row.rank?.title || 'Crew member' };
  return row.totalMeters > 0
    ? { value: formatDistance(row.totalMeters, 1), unit: plural(row.uploadCount, 'row'), detail: row.rank?.title || 'Crew member', exact: formatExactMeters(row.totalMeters) }
    : { waiting: true, unit: 'No rows yet', detail: row.rank?.title || 'Crew member' };
};

function Standings({ view }) {
  const { currentUser, getLeaderboard = [], getStreakLeaderboard = [], getAchievementsLeaderboard = [], getDistanceRecords = {}, setShowUserProfileModal } = useApp();
  const [distance, setDistance] = useState(2000);
  const [setupKey, setSetupKey] = useState('');
  const [search, setSearch] = useState('');
  const isRecords = view === 'records';
  const setups = getDistanceRecords[distance] || [];
  const setup = setups.find(group => group.key === setupKey) || setups[0];
  const rows = isRecords ? setup?.rows || [] : { alltime: getLeaderboard, streak: getStreakLeaderboard, achievements: getAchievementsLeaderboard }[view] || [];
  const query = search.trim().toLocaleLowerCase();
  // Places are given before searching, so a found rower keeps their real place.
  const found = rows.map((row, index) => ({ row, place: index + 1 }))
    .filter(({ row }) => ((isRecords ? row.user : row)?.name || 'Crew member').toLocaleLowerCase().includes(query));
  const label = VIEWS.find(([id]) => id === view)?.[1];

  return <div className="rc-standings">
    <p className="rc-standings-note">{NOTES[view]}</p>
    {view === 'alltime' && !query && <Shares rowers={rows} />}
    {isRecords && <div className="rc-record-pickers">
      <div className="rc-chips" role="group" aria-label="Record distance">{STANDARD_DISTANCES.map(item => <button type="button" key={item.meters}
        aria-pressed={distance === item.meters} onClick={() => setDistance(item.meters)}>{item.label}</button>)}</div>
      {setups.length > 0 && <label className="rc-setup">Machine and kind of row<select value={setup.key} onChange={event => setSetupKey(event.target.value)}>
        {setups.map(group => <option key={group.key} value={group.key}>{group.label.replace(' · ', ', ')}</option>)}</select></label>}
    </div>}
    {rows.length > 0 && <div className="rc-standings-tools">
      <label className="rc-search"><span className="rc-sr">Find a rower</span><CrewIcon name="search" size={20} />
        <input type="search" value={search} placeholder="Find a rower" onChange={event => setSearch(event.target.value)} /></label>
      <span role="status">{query ? `${found.length} of ` : ''}{plural(rows.length, isRecords ? 'rower' : 'member')}</span>
    </div>}
    {rows.length === 0 ? <div className="rc-empty"><h3>{EMPTY[view]?.[0]}</h3><p>{EMPTY[view]?.[1]}</p></div>
      : found.length === 0 ? <div className="rc-empty"><h3>No one by that name.</h3><button type="button" className="rc-btn is-quiet" onClick={() => setSearch('')}>Show everyone</button></div>
        : <ol className="rc-places" aria-label={label}>{found.map(({ row, place }) => {
          const user = isRecords ? row.user : row.profile || row;
          const own = user.id === currentUser?.uid;
          const { value, unit, detail, exact, waiting } = describe(view, row);
          return <li key={row.id} value={place}><button type="button" className={own ? 'is-you' : undefined} onClick={() => setShowUserProfileModal(user)}
            aria-label={`View ${user.name || 'crew member'} profile, ${waiting ? '' : `place ${place}, ${value} `}${unit}, ${detail}`}>
            <span className="rc-place" aria-hidden="true">{!waiting && place}</span>
            <CrewAvatar user={user} size={40} />
            <span className="rc-place-name">{user.name || 'Crew member'}{own && ' (you)'}<small>{detail}</small></span>
            <span className="rc-place-value" title={exact}>{!waiting && <strong>{value}</strong>}<small>{unit}</small></span>
          </button></li>;
        })}</ol>}
    <p className="rc-fine">{isRecords
      ? 'Checked by Row Crew from a photo. This isn’t an official race ranking, and intervals and unknown machines aren’t compared.'
      : 'Rows that are waiting for approval, not approved, or marked as a test don’t count.'}</p>
  </div>;
}

export default function Leaderboard() {
  const { selectedGroupId, getSelectedGroup, leaderboardTab, setLeaderboardTab, getLeaderboard = [], leaderboardStats, setShowCrewMap } = useApp();
  const view = VIEWS.some(([id]) => id === leaderboardTab) ? leaderboardTab : 'weekly';
  const rowed = getLeaderboard.filter(rower => rower.totalMeters > 0).length;
  const meters = leaderboardStats?.summary?.meters || 0;

  return <section className="rc-crew" aria-labelledby="crew-title">
    <header className="rc-head">
      <div><h2 id="crew-title">{selectedGroupId ? getSelectedGroup()?.name || 'Your group' : 'The crew'}</h2>
        <p>{meters > 0 ? `${plural(rowed, 'rower')}, ${formatDistance(meters)} together` : 'No rows yet. Someone has to be first.'}</p></div>
      <button type="button" className="rc-btn is-quiet is-small" aria-label="Open crew map" onClick={() => setShowCrewMap(true)}><CrewIcon name="map" size={19} />Map</button>
    </header>
    <div className="rc-tabs" role="group" aria-label="Crew view">
      {VIEWS.map(([id, label]) => <button type="button" key={id} aria-pressed={view === id} onClick={() => setLeaderboardTab(id)}>{label}</button>)}
    </div>
    {view === 'weekly' ? <CrewWeek /> : <Standings key={view === 'records' ? 'records' : 'people'} view={view} />}
    <GroupDetails />
  </section>;
}
