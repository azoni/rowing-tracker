import React from 'react';
import { useApp } from '../context/AppContext';
import { RANKS, getNextRank, getUserRank } from '../constants';
import { formatDistance, formatRemaining } from '../utils/distance';
import useDialog from '../utils/useDialog';
import CrewIcon from './CrewIcons';
import Icon from './Icon';
import './RankProgressModal.css';

export default function RankProgressModal() {
  const { showRankProgressModal, setShowRankProgressModal, currentUser, userProfile, leaderboardStats } = useApp();
  const open = Boolean(showRankProgressModal && currentUser && userProfile);
  const close = () => setShowRankProgressModal(false);
  const dialog = useDialog(open, close);
  if (!open) return null;
  const meters = leaderboardStats.byUser[currentUser.uid]?.totalMeters || 0;
  const rank = getUserRank(meters);
  const next = getNextRank(meters);
  return <div className="modal-overlay" onClick={close}>
    <div className="modal rank-progress-modal" ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="ranks-title" onClick={event => event.stopPropagation()}>
      <button type="button" className="modal-close" aria-label="Close ranks" onClick={close}>✕</button>
      <h2 id="ranks-title">Ranks</h2>
      <p>You’ve rowed {formatDistance(meters)}. Your rank is {rank.title}{next ? `, and ${next.title} is ${formatRemaining(next.minMeters - meters)} away` : ''}.</p>
      {next && <progress aria-label={`On the way to ${next.title}`} value={meters - rank.minMeters} max={next.minMeters - rank.minMeters} />}
      <ol className="rc-ranks">{RANKS.map(item => {
        const current = item.title === rank.title;
        const reached = meters >= item.minMeters;
        return <li key={item.title} className={`${reached ? 'is-reached' : ''} ${current ? 'is-current' : ''}`} aria-current={current ? 'true' : undefined}>
          <Icon name={item.emoji} size={28} />
          <span><strong>{item.title}</strong><small>{item.minMeters ? `From ${formatDistance(item.minMeters)}` : 'From the first stroke'}</small></span>
          {current ? <em>You</em> : reached ? <span className="rc-ranks-done"><CrewIcon name="check" size={18} /><span className="rc-sr">Reached</span></span> : null}
        </li>;
      })}</ol>
    </div>
  </div>;
}
