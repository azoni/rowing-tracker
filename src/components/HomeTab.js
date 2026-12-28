import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { getMonthlyProgram } from '../constants';
import { formatTimeDisplay } from '../utils';
import { getWaitingRows, groupFeedByWeek } from '../utils/crewFeed';
import { formatDistance, formatGoal, formatScore, plural } from '../utils/distance';
import { getDistanceStamps, getMonthlySummary } from '../utils/rowingGoals';
import { getAnalyticsDate, getAnalyticsEntries, summarizeRows } from '../utils/rowingAnalytics';
import { getWeeklyStats } from '../utils/weeklyStats';
import CrewIcon from './CrewIcons';
import FeedStory from './FeedStory';
import MonthlyMissions from './MonthlyMissions';
import WorldJourneyHero from './WorldJourneyHero';
import './HomeTab.css';

const KUDOS = '👏';
// Phones show the first three of these (HomeTab.css).
const LATEST = 5;

function QuickKudos({ item }) {
  const { getReactionCounts, hasUserReacted, toggleReaction } = useApp();
  const [saving, setSaving] = useState(false);
  const count = getReactionCounts(item.id)[KUDOS] || 0;
  const press = async () => {
    setSaving(true);
    try { await toggleReaction(item.id, KUDOS); } catch { /* App.js already tells the member. */ } finally { setSaving(false); }
  };
  return <button type="button" className="rc-kudos" aria-pressed={hasUserReacted(item.id, KUDOS)} disabled={saving} onClick={press}
    aria-label={`${KUDOS} Kudos for ${item.user?.name || 'this crew member'}’s row, ${count} so far`}><span aria-hidden="true">{KUDOS}</span>{count > 0 && count}</button>;
}

function Challenge({ monthly, upcoming, nextMonth, userId, now }) {
  const daysLeft = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1;
  const stamps = monthly.challenge.type === 'benchmark_tour'
    ? getDistanceStamps(monthly.userEntries.filter(entry => Number(entry.time) > 0), monthly.challenge.distances, monthly.challenge.tolerance) : null;
  return <details className="rc-fold">
    <summary><span><strong>{now.toLocaleDateString('en-US', { month: 'long' })}: {monthly.challenge.label}</strong>
      <small>{monthly.userScore ? `You’re number ${monthly.userRank} with ${formatScore(monthly.challenge, monthly.userScore)}` : 'The crew’s challenge this month'}, {plural(daysLeft, 'day')} left</small></span></summary>
    <div className="rc-fold-body">
      <h4>Everyone against everyone</h4>
      <p>{monthly.challenge.description}</p>
      {!monthly.userScore && <p>{stamps ? 'Row all three distances with a time to enter the standings.' : 'Your next row that fits enters you by itself.'}</p>}
      {stamps && <div className="mission-stamps" aria-label="Your monthly tour distances">{stamps.map(stamp => <span key={stamp.distance} className={stamp.entry ? 'collected' : ''}>
        {stamp.entry && <CrewIcon name="check" size={13} />}{stamp.distance / 1000}K<span className="rc-sr">{stamp.entry ? ' completed' : ' remaining'}</span></span>)}</div>}
      {monthly.leaderboard.length > 0 && <ol className="rc-podium">{monthly.leaderboard.slice(0, 3).map((row, index) => <li key={row.userId}>
        <span>{index + 1}</span><span>{row.user?.name?.split(' ')[0] || 'Rower'}{row.userId === userId && ' (you)'}</span><strong>{formatScore(monthly.challenge, row)}</strong></li>)}</ol>}
      <h4>Your own throwdown: {monthly.throwdown.label}</h4>
      {monthly.throwdown.description && <p>{monthly.throwdown.description}</p>}
      <progress aria-label={monthly.throwdown.label} value={Math.min(monthly.current, monthly.throwdown.target)} max={monthly.throwdown.target} />
      <p>{monthly.complete ? 'Done. Nicely rowed.' : formatGoal(monthly.throwdown, monthly.current)}</p>
      <h4>From {nextMonth.toLocaleDateString('en-US', { month: 'long' })} 1: {upcoming.challenge.label}</h4>
      <p>{upcoming.challenge.description} Your throwdown will be {upcoming.throwdown.label}. {upcoming.throwdown.description}</p>
    </div>
  </details>;
}

export default function HomeTab() {
  const { currentUser, userProfile, entries, users, isAdmin, totalMeters, getWeeklyLeaderboard = [], getActivityFeed, getReactionCounts, getItemComments,
    setActiveTab, setLeaderboardTab, setShowCrewMap, setShowLogModal, setShowSessionHistory, setShowUserProfileModal, setShowAdminPanel, loadPendingReviews } = useApp();
  if (!currentUser || !userProfile) return null;

  const now = new Date();
  const week = getWeeklyStats(getAnalyticsEntries(entries, currentUser.uid, now), currentUser.uid, now);
  const timed = summarizeRows(getAnalyticsEntries(entries, currentUser.uid, now).filter(row => getAnalyticsDate(row.date) >= week.start));
  const monthly = getMonthlySummary({ entries, users, userId: currentUser.uid, date: now, now });
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const waiting = getWaitingRows(entries);
  const yours = waiting.filter(entry => entry.userId === currentUser.uid).length;
  const hasResponses = id => getItemComments(id).length > 0 || Object.values(getReactionCounts(id)).some(count => count > 0);
  const latest = groupFeedByWeek(getActivityFeed('', 1, 'all').items, hasResponses).flatMap(week => week.items).slice(0, LATEST);
  const levels = monthly.missions.reduce((sum, mission) => sum + (mission.tiers?.length || 1), 0);
  const levelsDone = monthly.missions.reduce((sum, mission) => sum + (mission.completedTiers ?? (mission.complete ? 1 : 0)), 0);
  const go = tab => { setActiveTab(tab); window.scrollTo({ top: 0, behavior: 'instant' }); };
  const log = () => setShowLogModal(true);

  return <div className="rc-home">
    <WorldJourneyHero totalMeters={totalMeters} rowers={getWeeklyLeaderboard.map(user => ({ id: user.id, user }))} seatFree={week.sessions === 0}
      onOpen={() => setShowCrewMap(true)} onCrew={() => { setLeaderboardTab('weekly'); go('leaderboard'); }} />

    {(yours > 0 || (isAdmin && waiting.length > 0)) && <div className="rc-notice" role="note">
      <CrewIcon name="clock" size={22} />
      {isAdmin ? <><p><strong>{plural(waiting.length, 'row')} {waiting.length === 1 ? 'is' : 'are'} waiting for your approval.</strong> {waiting.length === 1 ? 'It counts' : 'They count'} as soon as you say yes.</p>
        <button type="button" className="rc-btn is-small" onClick={() => { setShowAdminPanel(true); loadPendingReviews(); }}>Look at {waiting.length === 1 ? 'it' : 'them'}</button></>
        : <p><strong>{plural(yours, 'row')} of yours {yours === 1 ? 'is' : 'are'} waiting for approval.</strong> {yours === 1 ? 'It counts' : 'They count'} as soon as an admin says yes.</p>}
    </div>}

    <section className="rc-latest" aria-labelledby="latest-title">
      <div className="rc-section-head"><h3 id="latest-title">Latest from the crew</h3><button type="button" className="rc-link" onClick={() => go('feed')}>All activity</button></div>
      {latest.length ? <ol>{latest.map(({ item, wins }) => {
        const own = item.userId === currentUser.uid;
        return <li key={item.id}><FeedStory item={item} wins={wins} own={own} brief onProfile={setShowUserProfileModal} />{item.type === 'row' && !own && <QuickKudos item={item} />}</li>;
      })}</ol> : <p className="rc-empty-line">Nothing yet. Your first row will be the first story here.</p>}
    </section>

    <section className="rc-your-week" aria-labelledby="week-title">
      <div className="rc-section-head"><h3 id="week-title">Your week</h3><button type="button" className="rc-link" onClick={() => setShowSessionHistory(true)}>Your logbook</button></div>
      <p className="rc-week-sum"><strong>{formatDistance(week.meters)}</strong> {week.sessions > 0 ? `in ${plural(week.sessions, 'row')} on ${plural(week.activeDays, 'day')}` : 'so far. Your next row moves the boat.'}</p>
      {week.sessions > 0 && <p className="rc-week-time">{timed.timedSessions ? `${formatTimeDisplay(timed.seconds)} on the machine${timed.timedSessions < week.sessions ? `, from the ${timed.timedSessions} of ${week.sessions} rows that have a time` : ''}.`
        : 'Add a time to a row to see your minutes here.'}</p>}
      <div className="rc-days" role="list" aria-label="Your activity this week, Monday to Sunday">
        {week.days.map(day => <div key={day.date.toISOString()} role="listitem" className={`${day.sessions ? 'has-row' : ''}${day.today ? ' is-today' : ''}${day.future ? ' is-future' : ''}`}
          aria-label={`${day.date.toLocaleDateString('en-US', { weekday: 'long' })}: ${day.meters.toLocaleString('en-US')} meters${day.today ? ', today' : day.future ? ', still to come' : ''}`}>
          <span aria-hidden="true">{day.sessions ? <CrewIcon name="check" size={16} /> : null}</span><small aria-hidden="true">{day.date.toLocaleDateString('en-US', { weekday: 'short' })}</small></div>)}
      </div>
      <button type="button" className="rc-btn rc-log" onClick={log}><CrewIcon name="plus" size={20} />Log a row</button>
    </section>

    <section className="rc-month" aria-labelledby="month-title">
      <div className="rc-section-head"><h3 id="month-title">This month</h3></div>
      <Challenge monthly={monthly} upcoming={getMonthlyProgram(nextMonth)} nextMonth={nextMonth} userId={currentUser.uid} now={now} />
      <details className="rc-fold">
        <summary><span><strong>Your missions</strong><small>{levelsDone} of {levels} levels done</small></span></summary>
        <div className="rc-fold-body"><MonthlyMissions missions={monthly.missions} onLog={log} /></div>
      </details>
    </section>
  </div>;
}
