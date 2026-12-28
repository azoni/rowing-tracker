import React from 'react';
import { useApp } from '../context/AppContext';
import { MONTH_NAMES } from '../constants';
import { shareCard } from '../utils/shareCard';
import { formatDistance, formatExactMeters, formatGoal, formatScore, ordinal, plural } from '../utils/distance';
import { CrewAvatar } from './Blade';
import CrewCard, { CardFacts } from './CrewCard';
import StorySlides from './StorySlides';

const change = percent => percent === 0 ? 'The same' : `${Math.abs(percent)}% ${percent > 0 ? 'more' : 'less'}`;

// What the crew does next: the coming month's goal and challenge.
const NextMonth = ({ stats }) => <ul className="rc-slide-list">
  <li><span>Your throwdown</span><b>{stats.nextThrowdown.label}</b><small>{stats.nextThrowdown.description || `${formatGoal(stats.nextThrowdown, 0).split(' of ')[1]} to reach.`}</small></li>
  <li><span>The crew’s challenge</span><b>{stats.nextChallenge.label}</b><small>{stats.nextChallenge.description}</small></li>
</ul>;

// Last month, one thing per page and a card to send at the end. An admin can open the running month as a preview.
export default function MonthlyRecapModal() {
  const { showMonthlyRecap, setShowMonthlyRecap, monthlyRecapSlide, setMonthlyRecapSlide, monthlyRecapCardRef, currentUser, userProfile,
    getMonthlyRecapStats, showToast, monthlyRecapMonth, setMonthlyRecapMonth } = useApp();
  if (!showMonthlyRecap || !currentUser) return null;

  const now = new Date();
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const { month, year } = monthlyRecapMonth || { month: lastMonth.getMonth(), year: lastMonth.getFullYear() };
  const stats = getMonthlyRecapStats(currentUser.uid, month, year);
  if (!stats) return null;

  const user = { ...userProfile, id: currentUser.uid };
  const { monthName, nextMonthName, comparison } = stats;
  const close = () => {
    if (monthlyRecapMonth === null) localStorage.setItem(`monthlyRecap_seen_${year}_${String(month).padStart(2, '0')}`, 'true');
    setShowMonthlyRecap(false);
    setMonthlyRecapSlide(0);
    setMonthlyRecapMonth(null);
  };

  const start = { key: 'start', title: `Your ${monthName} in rowing`, text: `Here’s how ${monthName} ${year} went.` };
  const next = { key: 'next', wide: true, title: `Next up: ${nextMonthName}`, body: <NextMonth stats={stats} /> };
  const slides = stats.hasData ? [
    start,
    { key: 'throwdown', title: stats.throwdown.label, text: `${stats.throwdownComplete ? `You finished your ${monthName} throwdown` : `Your ${monthName} throwdown got to ${Math.round(stats.throwdownPct)}%`}: ${formatGoal(stats.throwdown, stats.throwdownCurrent)}.`,
      body: <span className="rc-slide-meter" aria-hidden="true"><span style={{ width: `${Math.min(100, stats.throwdownPct)}%` }} /></span> },
    { key: 'challenge', wide: true, title: stats.challenge.label, text: stats.challengeLeaderboard.length ? `How the crew’s ${monthName} challenge ended.` : `Nobody entered the crew’s ${monthName} challenge.`, body: <>
      {stats.challengeLeaderboard.length > 0 && <ol className="rc-slide-list has-people">{stats.challengeLeaderboard.map(row => <li key={row.userId} className={row.userId === currentUser.uid ? 'is-you' : ''}>
        <CrewAvatar user={{ ...row.user, id: row.userId }} size={38} /><span>{row.userId === currentUser.uid ? 'You' : row.user?.name || 'Rower'}</span><b>{formatScore(stats.challenge, row)}</b></li>)}</ol>}
      {stats.userChallengeRank > 3 && <p>You came {ordinal(stats.userChallengeRank)} with {formatScore(stats.challenge, stats.userChallengeScore)}.</p>}
      {!stats.userChallengeScore && stats.challengeLeaderboard.length > 0 && <p>You weren’t in this one. There’s a new one every month.</p>}
    </> },
    { key: 'numbers', wide: true, title: `You rowed ${formatDistance(stats.totalMeters)}.`, body: <ul className="rc-slide-list">
      <li><span>Rows</span><b>{stats.sessionCount}</b></li><li><span>Days with a row</span><b>{stats.uniqueDaysRowed}</b></li><li><span>Days in a row</span><b>{stats.bestStreak}</b></li>
      <li><span>Longest row</span><b>{formatExactMeters(stats.bestSingleRow)}</b></li><li><span>Average row</span><b>{formatExactMeters(stats.avgMetersPerSession)}</b></li></ul> },
    comparison ? { key: 'comparison', wide: true, title: comparison.metersDelta === 0 ? `Exactly as far as in ${comparison.prevMonthName}.` : `${formatDistance(Math.abs(comparison.metersDelta))} ${comparison.metersDelta > 0 ? 'further' : 'less'} than in ${comparison.prevMonthName}.`,
      body: <ul className="rc-slide-list">
        <li><span>Distance</span><b>{change(comparison.metersDeltaPct)}</b><small>From {formatDistance(comparison.prevMeters)} to {formatDistance(stats.totalMeters)}</small></li>
        <li><span>Rows</span><b>{change(comparison.sessionsDeltaPct)}</b><small>From {comparison.prevSessions} to {stats.sessionCount}</small></li></ul> }
      : { key: 'comparison', title: 'This month sets the mark.', text: `You had no rows in ${MONTH_NAMES[(month + 11) % 12]}, so there’s nothing to compare yet.` },
    next,
    { key: 'card', wide: true, body: <CrewCard ref={monthlyRecapCardRef} user={user} when={`${monthName} ${year}`}>
      <div><p className="rc-card-who">{user.name} rowed</p><p className="rc-card-big">{formatDistance(stats.totalMeters)}</p></div>
      <CardFacts facts={[[stats.sessionCount.toLocaleString('en-US'), stats.sessionCount === 1 ? 'row' : 'rows'], [formatExactMeters(stats.bestSingleRow), 'longest row'], [plural(stats.bestStreak, 'day'), 'in a row']]} />
    </CrewCard> },
  ] : [
    start,
    { key: 'none', title: `You took a break in ${monthName}.`, text: 'The boat kept your seat.' },
    next,
  ];

  return <StorySlides label={`Your ${monthName} in rowing`} slides={slides} index={monthlyRecapSlide} setIndex={setMonthlyRecapSlide} user={user} onClose={close}
    shareLabel="Share your month" onShare={stats.hasData ? () => shareCard(monthlyRecapCardRef.current, { file: `row-crew-${monthName.toLowerCase()}-${year}.png`, title: `My ${monthName} with Row Crew`,
      text: `🚣 My ${monthName} with Row Crew: ${formatExactMeters(stats.totalMeters)} rowed!`, showToast }) : null} />;
}
