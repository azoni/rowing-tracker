import React from 'react';
import Icon from './Icon';
import Blade, { CrewAvatar } from './Blade';
import BadgeArtwork from './BadgeArtwork';
import { useApp } from '../context/AppContext';
import { formatTimeDisplay } from '../utils';
import { ACHIEVEMENTS, getNextRank, getUserRank } from '../constants';
import { formatDistance, formatExactMeters, formatRemaining } from '../utils/distance';
import { formatAchievementProgress } from '../utils/achievementDisplay';
import { LogbookRow } from './LogbookModal';
import RowingAnalytics from './RowingAnalytics';
import { getAnalyticsDate, getAnalyticsEntries, summarizeRows } from '../utils/rowingAnalytics';
import { getBestRowStreak } from '../utils/rowingGoals';
import { getSummaryYear } from '../utils/yearSummary';
import './ProgressAndCrew.css';
import './ProgressShowcase.css';

const PAGE_SIZE = 6;
const CATEGORIES = ['distance', 'sessions', 'streaks', 'time', 'calories', 'pace', 'habits', 'fun', 'milestones'];
const earnedDate = value => {
  if (!value) return null;
  const date = value?.toDate ? value.toDate() : new Date(value);
  return Number.isFinite(date.getTime()) ? date : null;
};

function StatsTab() {
  const {
    currentUser, userProfile, isAdmin, entries,
    getUserAchievements, getAchievementProgress, setShowAchievementModal,
    setShowSessionHistory, setShowRankProgressModal, setShowSettingsModal,
    setShowAdminPanel, loadPendingReviews, handleSignOut, handleSignIn,
    setShowLogModal, setShowWrapped, setShowChangelogModal,
  } = useApp();
  const [achievementFilter, setAchievementFilter] = React.useState('next');
  const [categoryFilter, setCategoryFilter] = React.useState('all');
  const [search, setSearch] = React.useState('');
  const [page, setPage] = React.useState(0);
  const filter = currentUser ? achievementFilter : 'all';
  const earned = currentUser ? getUserAchievements(currentUser.uid) : [];
  const earnedById = new Map(earned.map(achievement => [achievement.id, achievement]));
  const query = search.trim().toLocaleLowerCase();
  const latestEarned = [...earned].sort((a, b) => (earnedDate(b.unlockedDate)?.getTime() || 0) - (earnedDate(a.unlockedDate)?.getTime() || 0))[0];
  const latestAchievement = latestEarned && (ACHIEVEMENTS.find(achievement => achievement.id === latestEarned.id) || latestEarned);
  const achievementItems = ACHIEVEMENTS.map(achievement => ({
    achievement,
    earned: earnedById.get(achievement.id),
    progress: currentUser ? getAchievementProgress(currentUser.uid, achievement) : { current: 0, target: 1 },
  })).filter(item => (
    (filter === 'all' || (filter === 'earned' ? !!item.earned : !item.earned)) &&
    (categoryFilter === 'all' || (categoryFilter.startsWith('level:')
      ? item.achievement.difficulty === categoryFilter.slice(6) : item.achievement.category === categoryFilter)) &&
    (!query || [item.achievement.name, item.achievement.desc, item.achievement.category, item.achievement.difficulty].filter(Boolean).join(' ').toLocaleLowerCase().includes(query))
  )).sort((a, b) => {
    if (filter === 'next') {
      return (b.progress.target > 0 ? b.progress.current / b.progress.target : 0) -
        (a.progress.target > 0 ? a.progress.current / a.progress.target : 0);
    }
    if (filter === 'earned') return (earnedDate(b.earned?.unlockedDate)?.getTime() || 0) - (earnedDate(a.earned?.unlockedDate)?.getTime() || 0);
    return 0;
  });
  const totalPages = Math.max(1, Math.ceil(achievementItems.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages - 1);
  const pageItems = achievementItems.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);
  const userEntries = currentUser ? getAnalyticsEntries(entries, currentUser.uid) : [];
  const { meters: totalMeters, seconds: totalTime, activeDays, timedSessions } = summarizeRows(userEntries);
  const longestRow = userEntries.reduce((best, entry) => Math.max(best, Number(entry.meters) || 0), 0);
  const averageRow = userEntries.length ? Math.round(totalMeters / userEntries.length) : 0;
  const bestStreak = getBestRowStreak(userEntries);
  const rank = getUserRank(totalMeters);
  const nextRank = getNextRank(totalMeters);
  const rankShare = nextRank ? Math.min(100, Math.max(0, (totalMeters - rank.minMeters) / (nextRank.minMeters - rank.minMeters) * 100)) : 100;
  const now = new Date();
  // The logbook also shows rows that don't count (yet), and says so.
  const latestRows = (currentUser ? entries : []).filter(entry => entry.userId === currentUser.uid && !entry.isTest && typeof entry.date !== 'boolean' &&
    ['number', 'string'].includes(typeof entry.meters) && Number.isFinite(Number(entry.meters)) && Number(entry.meters) > 0 &&
    Number.isFinite(getAnalyticsDate(entry.date).getTime()) && getAnalyticsDate(entry.date) <= now)
    .sort((a, b) => getAnalyticsDate(b.date) - getAnalyticsDate(a.date)).slice(0, 3);

  return (
    <section className="more-section progress-screen progress-showcase" aria-labelledby="progress-heading">
      {currentUser ? <header className="rc-you">
        <CrewAvatar user={{ ...userProfile, id: currentUser.uid }} size={72} />
        <div className="rc-you-name"><h2 id="progress-heading">{userProfile?.name || 'You'}</h2>
          <button type="button" className="rc-link" onClick={() => setShowSettingsModal(true)}>Edit profile</button></div>
        <div className="rc-you-blade"><span className="rc-you-oar" aria-hidden="true"><Blade user={{ id: currentUser.uid }} /></span><span>Your blade. It’s how the crew spots you in the boat.</span></div>
        <button type="button" className="rc-rank" onClick={() => setShowRankProgressModal(true)}>
          <Icon name={rank.emoji} size={30} /><span><strong>{rank.title}</strong><small>{nextRank ? `${formatRemaining(nextRank.minMeters - totalMeters)} to ${nextRank.title}` : 'The highest rank there is'}</small>
            <progress value={rankShare} max="100" aria-hidden="true" /></span></button>
      </header> : <header className="rc-head"><div><h2 id="progress-heading">Badges</h2><p>Everything the crew can earn.</p></div></header>}
      {currentUser ? (
        <>
          <div className="progress-overview">
            <div className="progress-total"><span>Lifetime distance</span><strong title={formatExactMeters(totalMeters)}>{formatDistance(totalMeters)}</strong><span>{userEntries.length.toLocaleString()} {userEntries.length === 1 ? 'row' : 'rows'} in the books</span></div>
            <div className="progress-overview-secondary"><div><strong>{activeDays}</strong><span>days rowed</span></div><div><strong>{totalTime > 0 ? formatTimeDisplay(totalTime) : '—'}</strong><span>recorded time</span><small>{timedSessions} of {userEntries.length} rows have a time</small></div></div>
          </div>
          {userEntries.length > 0 ? (
            <div className="progress-records" aria-label="Your rowing records">
              <div><Icon name="ui_trophy" size={17} /><strong>{formatExactMeters(longestRow)}</strong><span>longest row</span></div>
              <div><Icon name="ui_rowing" size={17} /><strong>{formatExactMeters(averageRow)}</strong><span>average row</span></div>
              <div><Icon name="ui_fire" size={17} /><strong>{bestStreak} {bestStreak === 1 ? 'day' : 'days'}</strong><span>best streak</span></div>
            </div>
          ) : (
            <div className="progress-first-row"><p>Your first row starts the story. Add a monitor photo or enter your distance.</p><button onClick={() => setShowLogModal(true)}>Log your first row</button></div>
          )}
        </>
      ) : (
        <div className="progress-guest"><p>Keep your rowing history, see your progress, and collect achievements along the way.</p><button onClick={handleSignIn}>Sign in to track your rows</button></div>
      )}
      {latestRows.length > 0 && <section className="rc-logbook" aria-labelledby="logbook-title">
        <div className="rc-section-head"><h3 id="logbook-title">Your latest rows</h3><button type="button" className="rc-link" onClick={() => setShowSessionHistory(true)}>Whole logbook</button></div>
        <ul className="rc-logbook-rows">{latestRows.map(row => <LogbookRow key={row.id} row={row} />)}</ul>
      </section>}
      {currentUser && <RowingAnalytics entries={entries} userId={currentUser.uid} />}
      <div className="progress-achievements">
        <div className="progress-section-heading"><div><h3>{currentUser ? 'Your badges' : 'All badges'}</h3><p>{currentUser ? 'What you’ve earned, and what’s closest.' : 'Sign in to start collecting.'}</p></div><span className="progress-earned-count">{currentUser ? `${earned.length} / ${ACHIEVEMENTS.length} earned` : `${ACHIEVEMENTS.length} to discover`}</span></div>
        {currentUser && latestEarned && <button className="progress-latest-earned" onClick={() => {
          const achievement = ACHIEVEMENTS.find(item => item.id === latestEarned.id);
          if (achievement) setShowAchievementModal({ ...achievement, progress: getAchievementProgress(currentUser.uid, achievement), unlockedDate: latestEarned.unlockedDate });
        }}><BadgeArtwork achievement={latestAchievement} size={64} className="progress-latest-artwork" /><span className="progress-latest-copy"><small>{earnedDate(latestEarned.unlockedDate) ? 'Latest in your collection' : 'In your collection'}</small><strong>{latestAchievement.name}</strong></span><span className="progress-latest-detail">View badge</span></button>}
        {currentUser && <div className="progress-status-filters" role="group" aria-label="Achievement status">
          {[{ key: 'next', label: 'Next up' }, { key: 'earned', label: 'Earned' }, { key: 'all', label: 'All badges' }].map(item => <button key={item.key} aria-pressed={filter === item.key} className={filter === item.key ? 'active' : ''} onClick={() => { setAchievementFilter(item.key); setPage(0); }}>{item.label}</button>)}
        </div>}
        <div className="progress-library-tools">
          <label className="progress-search"><span>Find a badge</span><span className="progress-search-field"><Icon name="ui_search" size={18} /><input type="search" value={search} placeholder="Name or challenge…" onChange={event => { setSearch(event.target.value); setPage(0); }} /></span></label>
          <label className="progress-category"><span>Category or level</span><select value={categoryFilter} onChange={event => { setCategoryFilter(event.target.value); setPage(0); }}><option value="all">All categories</option><optgroup label="Badge levels">{['starter', 'build', 'stretch'].map(level => <option key={level} value={`level:${level}`}>{level.charAt(0).toUpperCase() + level.slice(1)}</option>)}</optgroup><optgroup label="Categories">{CATEGORIES.map(category => <option key={category} value={category}>{category.charAt(0).toUpperCase() + category.slice(1)}</option>)}</optgroup></select></label>
        </div>
        <div className="progress-library-summary"><p aria-live="polite" aria-atomic="true">{achievementItems.length} {achievementItems.length === 1 ? 'badge' : 'badges'}{filter === 'next' ? ' to work toward, closest first' : filter === 'earned' ? ' earned, newest first' : ' to explore'}{query ? ` matching “${search.trim()}”` : ''}</p>{(query || categoryFilter !== 'all') && <button onClick={() => { setSearch(''); setCategoryFilter('all'); setPage(0); }}>Clear filters</button>}</div>
        <div className="progress-badge-list">
          {pageItems.map(({ achievement, progress, earned: unlocked }) => {
            const percent = Math.min(100, Math.max(0, progress.target > 0 ? progress.current / progress.target * 100 : 0));
            return <button key={achievement.id} className={`progress-badge-card ${unlocked ? 'is-earned' : ''}`} onClick={() => setShowAchievementModal({ ...achievement, progress, unlockedDate: unlocked?.unlockedDate })}>
              <BadgeArtwork achievement={achievement} size={80} className="progress-badge-artwork" />
              <span className="progress-badge-copy"><span className="progress-badge-classification"><span>{achievement.category}</span>{achievement.difficulty && <>{' '}<span className="badge-difficulty">{achievement.difficulty}</span></>}</span><strong>{achievement.name}</strong><span className="progress-badge-description">{achievement.desc}</span></span>
              <span className="progress-badge-footer">
                {unlocked ? <span className="progress-badge-earned"><Icon name="ui_check" size={14} /> Earned{earnedDate(unlocked.unlockedDate) ? ` ${earnedDate(unlocked.unlockedDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}` : ''}</span> : currentUser ? <span className="progress-badge-progress"><span className="progress-badge-numbers"><span>{formatAchievementProgress(achievement, progress)}</span><span>{Math.floor(percent)}%</span></span><span className="progress-badge-meter" aria-hidden="true"><span style={{ width: `${percent}%` }} /></span></span> : <span className="progress-badge-discover">Discover this badge</span>}
              </span>
            </button>;
          })}
        </div>
        {pageItems.length === 0 && <div className="progress-no-badges"><Icon name="ui_medal" size={28} /><p>{query || categoryFilter !== 'all' ? 'No badges match these filters. Try another name or category.' : filter === 'earned' ? 'Your collection starts with your next row.' : filter === 'next' ? 'You have earned every badge in this collection.' : 'No badges in this view.'}</p><button onClick={() => { setAchievementFilter('all'); setCategoryFilter('all'); setSearch(''); setPage(0); }}>Explore all badges</button></div>}
        {totalPages > 1 && <div className="progress-pagination"><button onClick={() => setPage(currentPage - 1)} disabled={currentPage === 0} aria-label="Previous achievements">Previous</button><span aria-live="polite">{currentPage + 1} of {totalPages}</span><button onClick={() => setPage(currentPage + 1)} disabled={currentPage + 1 >= totalPages} aria-label="Next achievements">Next</button></div>}
      </div>
      {currentUser && <div className="account-section progress-account"><h3>Your account</h3><div className="account-buttons">
        <button className="account-btn" onClick={() => setShowSessionHistory(true)}><span className="account-btn-icon"><Icon name="ui_history" size={18} /></span><span className="account-btn-text">Your logbook</span></button>
        <button className="account-btn" onClick={() => setShowWrapped(true)}><span className="account-btn-icon"><Icon name="ui_gift" size={18} /></span><span className="account-btn-text">Your {getSummaryYear()} in rowing</span></button>
        <button className="account-btn" onClick={() => setShowRankProgressModal(true)}><span className="account-btn-icon"><Icon name="ui_medal" size={18} /></span><span className="account-btn-text">Ranks and next level</span></button>
        <button className="account-btn" onClick={() => setShowSettingsModal(true)}><span className="account-btn-icon"><Icon name="ui_settings" size={18} /></span><span className="account-btn-text">Profile and settings</span></button>
        <button className="account-btn" onClick={() => setShowChangelogModal(true)}><span className="account-btn-icon"><Icon name="ui_celebrate" size={18} /></span><span className="account-btn-text">What’s new</span></button>
        {isAdmin && <button className="account-btn admin" onClick={() => { setShowAdminPanel(true); loadPendingReviews(); }}><span className="account-btn-icon"><Icon name="ui_shield" size={18} /></span><span className="account-btn-text">Admin panel</span></button>}
      </div><button className="progress-signout" onClick={handleSignOut}>Sign out</button></div>}
    </section>
  );
}

export default StatsTab;
