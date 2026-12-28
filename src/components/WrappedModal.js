import React from 'react';
import { useApp } from '../context/AppContext';
import { shareCard } from '../utils/shareCard';
import { formatDistance, formatExactMeters, firstName, ordinal, plural } from '../utils/distance';
import BadgeArtwork from './BadgeArtwork';
import CrewCard, { CardFacts } from './CrewCard';
import Icon from './Icon';
import StorySlides from './StorySlides';

const day = date => date.toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
const Rank = ({ rank, size = 34 }) => <span><Icon name={rank.emoji} size={size} />{rank.title}</span>;

// Your year in rowing, one fact per page and a card to send at the end.
export default function WrappedModal() {
  const { showWrapped, setShowWrapped, currentUser, userProfile, getWrappedStats, wrappedSlide, setWrappedSlide, wrappedCardRef, showToast } = useApp();
  const stats = showWrapped && currentUser ? getWrappedStats(currentUser.uid) : null;
  if (!stats) return null;

  const user = { ...userProfile, id: currentUser.uid };
  const { year } = stats;
  const close = () => { setShowWrapped(false); setWrappedSlide(0); };
  const slides = stats.hasData ? [
    { key: 'start', title: `Your ${year} in rowing`, text: `${firstName(user)}, here’s what your year added up to.` },
    { key: 'meters', title: `You rowed ${formatExactMeters(stats.totalMeters)}.`, text: stats.bridgeCrossings > 0
      && `That’s ${stats.bridgeCrossings === 1 ? 'once' : `${stats.bridgeCrossings.toLocaleString('en-US')} times`} across the Golden Gate Bridge.` },
    { key: 'rows', title: stats.sessionCount === 1 ? 'You showed up once.' : `You showed up ${stats.sessionCount} times.`, text: stats.sessionCount === 1 ? 'That’s how it starts.'
      : stats.daysRowed === 1 ? 'All on the same day.' : `On ${stats.daysRowed} different days.` },
    stats.favoriteDayCount > 1 && { key: 'day', title: `${stats.favoriteDay} was your day.`, text: stats.favoriteDayCount === stats.sessionCount ? `Every row was on a ${stats.favoriteDay}.`
      : `${stats.favoriteDayCount} of your ${stats.sessionCount} rows were on a ${stats.favoriteDay}.` },
    { key: 'month', title: `${stats.bestMonth} was your biggest month.`, text: `${formatExactMeters(stats.bestMonthMeters)} in that month alone.` },
    { key: 'longest', title: `Your longest row: ${formatExactMeters(stats.bestRow)}.`, text: `On ${day(stats.bestRowDate)}, in one go.` },
    stats.bestStreak > 1 && { key: 'streak', title: `${stats.bestStreak} days in a row.`, text: 'Your longest run of rowing days this year.' },
    stats.rankImproved && { key: 'rank', title: `You reached ${stats.currentRank.title}.`, text: `Up from ${stats.startRank.title} at the start of the year.` },
    stats.achievementsUnlocked.length > 0 && { key: 'badges', title: `You earned ${plural(stats.achievementsUnlocked.length, 'badge')}.`,
      body: <div className="rc-slide-badges">{stats.achievementsUnlocked.slice(0, 6).map(badge => <BadgeArtwork key={badge.id} achievement={badge} size={84} />)}</div> },
    stats.rowers > 1 && { key: 'place', title: `You’re ${ordinal(stats.place)} of ${stats.rowers} rowers.`, text: 'Counting every meter each of you has rowed here.' },
    { key: 'card', wide: true, body: <CrewCard ref={wrappedCardRef} user={user} when={String(year)}>
      <div><p className="rc-card-who">{user.name} rowed</p><p className="rc-card-big">{formatDistance(stats.totalMeters)}</p></div>
      <CardFacts facts={[[stats.sessionCount.toLocaleString('en-US'), stats.sessionCount === 1 ? 'row' : 'rows'], [formatExactMeters(stats.bestRow), 'longest row'], [plural(stats.bestStreak, 'day'), 'in a row']]} />
      <div className="rc-card-rank"><Rank rank={stats.currentRank} size={26} /></div>
    </CrewCard> },
  ].filter(Boolean) : [
    { key: 'start', title: `Your ${year} in rowing`, text: 'It’s still an empty page.' },
    { key: 'none', title: 'Your first row starts it.', text: `Log a row and this summary begins to fill. Your rank today: ${stats.currentRank.title}.` },
  ];

  return <StorySlides label={`Your ${year} in rowing`} slides={slides} index={wrappedSlide} setIndex={setWrappedSlide} user={user} onClose={close}
    shareLabel="Share your year" onShare={stats.hasData ? () => shareCard(wrappedCardRef.current, { file: `row-crew-${year}.png`, title: `My ${year} with Row Crew`,
      text: `🚣 My ${year} with Row Crew: ${formatExactMeters(stats.totalMeters)} rowed!`, showToast }) : null} />;
}
