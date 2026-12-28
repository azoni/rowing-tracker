import React from 'react';
import { ACHIEVEMENTS, getMachineName } from '../constants';
import { calculatePace, formatTimeAgo, formatTimeDisplay } from '../utils';
import { formatExactMeters, formatRemaining, listNames } from '../utils/distance';
import { CrewAvatar } from './Blade';
import BadgeArtwork from './BadgeArtwork';
import CrewIcon from './CrewIcons';
import Icon from './Icon';
import './FeedStory.css';

const asDate = value => value?.toDate ? value.toDate() : new Date(value);
// Today and yesterday in words, then the day it was.
const dayOf = (date, now = new Date()) => {
  if (date.toDateString() === now.toDateString()) return formatTimeAgo(date);
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', ...(date.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}) });
};
const positive = value => Number.isFinite(Number(value)) && Number(value) > 0;
const SESSIONS = { timed: 'Timed row', distance: 'Set distance', interval: 'Intervals' };
const badgeDefinition = achievement => ACHIEVEMENTS.find(badge => badge.id === achievement?.id) || achievement;
const badgesOf = item => (item.achievements?.length ? item.achievements : [item.achievement]).filter(Boolean);
const badgeNames = item => listNames(badgesOf(item).map(badge => badge.name), 4, count => `${count} more`);

const rowStatus = item => {
  if (item.verificationStatus === 'verified') return { label: 'Photo verified', icon: 'check', kind: 'verified' };
  if (['pending', 'pending_review'].includes(item.verificationStatus)) return { label: 'Waiting for approval, not counted yet', icon: 'clock', kind: 'waiting' };
  if (item.verificationStatus === 'rejected') return { label: 'Not approved, not counted', kind: 'waiting' };
  if (!item.verificationStatus || ['manual', 'unverified'].includes(item.verificationStatus)) return { label: 'Entered by hand', kind: 'manual' };
  return { label: 'Not verified', kind: 'manual' };
};

// What happened, as the end of a sentence that starts with a name.
export const storyText = (item, own = false) => {
  const their = own ? 'your' : 'their';
  switch (item.type) {
    case 'row': return ['rowed', positive(item.meters) ? formatExactMeters(item.meters) : 'an unknown distance'];
    case 'achievement': return ['earned', badgeNames(item)];
    case 'rank': return ['reached the rank of', item.rank?.rank];
    case 'join': return ['joined the crew'];
    case 'group_created': return ['started the group', item.groupName];
    case 'group_joined': return ['joined the group', item.groupName];
    case 'challenge_created': return ['started the challenge', item.challengeName, item.groupName && `in ${item.groupName}`];
    case 'throwdown_completed': return [`finished ${their} ${item.monthName} throwdown:`, item.throwdownLabel];
    case 'distance_record': return item.isFirstRecord
      ? [`rowed ${their} first timed ${item.distanceLabel} in`, formatTimeDisplay(item.time)]
      : [`beat ${their} best ${item.distanceLabel} in`, formatTimeDisplay(item.time), item.previousBest && `(it was ${formatTimeDisplay(item.previousBest)})`];
    default: return ['has news'];
  }
};
export const storySentence = (item, own = false) => item.type === 'port' ? `The boat reached ${item.stop.label}`
  : [own ? 'You' : item.user?.name || 'A crew member', ...storyText(item, own)].filter(Boolean).join(' ');

function Art({ item, size }) {
  if (item.type === 'achievement') return <BadgeArtwork achievement={badgeDefinition(badgesOf(item)[0])} size={size} />;
  if (item.type === 'rank') return <Icon name={item.rank?.emoji} size={size * .72} />;
  return <CrewIcon name="medal" size={size * .72} />;
}

function Wins({ wins, own }) {
  if (!wins.length) return null;
  return <ul className="rc-wins">
    {wins.map(win => {
      const [verb, what, more] = storyText(win, own);
      return <li key={win.id}><span className="rc-win-art" aria-hidden="true"><Art item={win} size={30} /></span>
        <span>{verb.charAt(0).toUpperCase() + verb.slice(1)} <strong>{what}</strong>{more && ` ${more}`}</span></li>;
    })}
  </ul>;
}

// The line that explains the sentence: a row's time and pace, or how the boat got to a port.
const explain = (item, own) => {
  if (item.type === 'row') return positive(item.time)
    ? `${formatTimeDisplay(Number(item.time))}${positive(item.meters) ? ` at ${calculatePace(Number(item.meters), Number(item.time))} per 500\u00a0m` : ''}` : null;
  if (item.type === 'port') return `${own ? 'Your' : `${item.user?.name || 'A crew member'}’s`} row took it there.${item.next
    ? ` ${item.next.label.replace(' · Home', '')} is ${formatRemaining(item.next.meters - item.stop.meters)} further.` : ''}`;
  return null;
};

function RowFacts({ item }) {
  const status = rowStatus(item);
  const session = SESSIONS[item.sessionType];
  const machine = item.machineType && getMachineName(item.machineType, item.machineCustomName);
  const how = session && machine ? `${session} on ${machine}` : session || machine;
  return <>
    {how && <span>{how}</span>}{' '}
    <span className={`rc-story-status is-${status.kind}`}>{status.icon && <CrewIcon name={status.icon} size={15} />}{status.label}</span>
  </>;
}

// One thing that happened. brief leaves out the details, for the short list on Home.
export default function FeedStory({ item, wins = [], own = false, brief = false, onProfile, children }) {
  const date = asDate(item.date);
  const known = Number.isFinite(date.getTime());
  const [verb, what, more] = item.type === 'port' ? [] : storyText(item, own);
  const name = item.user?.name || 'A crew member';
  const explained = brief ? null : explain(item, own);

  return <article className={`rc-story is-${item.type}${brief ? ' is-brief' : ''}`} aria-label={storySentence(item, own)}>
    {item.type === 'port'
      ? <span className="rc-story-port" aria-hidden="true"><CrewIcon name="map" size={22} /></span>
      : <button type="button" className="rc-story-face" disabled={!item.user} aria-label={`View ${name} profile`} onClick={() => onProfile(item.user)}>
        <CrewAvatar user={item.user} size={brief ? 36 : 44} showBody={!brief && Boolean(item.user?.avatar?.head)} />
      </button>}
    <div className="rc-story-body">
      <p className="rc-story-line">{item.type === 'port' ? <>The boat reached <strong>{item.stop.label}</strong></>
        : <><button type="button" className="rc-story-name" disabled={!item.user} onClick={() => onProfile(item.user)}>{own ? 'You' : name}</button>{' '}
          {verb}{what && <> <strong>{what}</strong></>}{more && ` ${more}`}</>}</p>
      {explained && <p className="rc-story-pace">{explained}</p>}
      <p className="rc-story-meta"><time dateTime={known ? date.toISOString() : undefined} title={known ? date.toLocaleString() : undefined}>{known ? dayOf(date) : 'Date unknown'}</time>{' '}
        {item.type === 'row' && !brief && <RowFacts item={item} />}</p>
      {item.type === 'achievement' && !brief && <span className="rc-story-badges" aria-hidden="true">
        {badgesOf(item).slice(0, 4).map(badge => <BadgeArtwork key={badge.id} achievement={badgeDefinition(badge)} size={46} />)}</span>}
      {brief ? wins.length > 0 && <p className="rc-story-pace">{wins.map(win => storyText(win, own).filter(Boolean).join(' ')).map(text => text.charAt(0).toUpperCase() + text.slice(1)).join('. ')}</p>
        : <Wins wins={wins} own={own} />}
      {children}
    </div>
  </article>;
}
