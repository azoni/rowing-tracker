import React from 'react';
import { useApp } from '../context/AppContext';
import { formatDistance, formatExactMeters, plural } from '../utils/distance';
import useDialog from '../utils/useDialog';
import CrewCard, { CardFacts } from './CrewCard';
import './ShareCardModal.css';

// Right after a row is saved: the picture to send to a friend.
export default function ShareCardModal() {
  const { showShareModal, handleCloseShare, shareCardRef, userProfile, shareImageUrl, lastSessionMeters, lastSessionTotalMeters, calculateStreak,
    currentUser, linkCopied, isCopying, handleCopyLink } = useApp();
  const dialog = useDialog(showShareModal, handleCloseShare);
  if (!showShareModal) return null;

  const user = { ...userProfile, id: currentUser?.uid };
  const streak = calculateStreak(currentUser?.uid);
  return <div className="modal-overlay" onClick={handleCloseShare}>
    <div className="modal rc-share" ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="share-title" onClick={event => event.stopPropagation()}>
      <button type="button" className="modal-close" aria-label="Close" onClick={handleCloseShare}>✕</button>
      <h2 id="share-title">Share your row</h2>
      <CrewCard ref={shareCardRef} user={user} when={new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}>
        {shareImageUrl && <div className="rc-card-photo" role="img" aria-label="Your photo of the monitor" style={{ backgroundImage: `url("${shareImageUrl}")` }} />}
        <div><p className="rc-card-who">{user.name || 'A crew member'} rowed</p><p className="rc-card-big">{formatExactMeters(lastSessionMeters)}</p></div>
        <CardFacts facts={[streak > 0 && [plural(streak, 'day'), 'in a row'], lastSessionTotalMeters > 0 && [formatDistance(lastSessionTotalMeters), 'in all']].filter(Boolean)} />
      </CrewCard>
      <div className="rc-share-actions">
        <button type="button" className="rc-btn is-quiet" onClick={handleCloseShare}>Done</button>
        <button type="button" className="rc-btn" onClick={handleCopyLink} disabled={isCopying}>{isCopying ? 'Making the picture…' : linkCopied ? 'Ready to send' : 'Share'}</button>
      </div>
    </div>
  </div>;
}
