import React, { useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { APP_VERSION, CHANGELOG } from '../constants';
import Icon from './Icon';
import BadgeArtwork from './BadgeArtwork';
import { formatAchievementProgress } from '../utils/achievementDisplay';
import { cheerRecord } from '../utils/cheer';
import { formatExactMeters } from '../utils/distance';
import useDialog from '../utils/useDialog';
import { CrewMark } from './CrewIdentity';
import './AchievementModal.css';
import './SmallModals.css';

export function PRModal() {
  const { showPRModal, setShowPRModal } = useApp();
  const close = () => setShowPRModal(null);
  const dialog = useDialog(Boolean(showPRModal), close);
  useEffect(() => { if (showPRModal) cheerRecord(); }, [showPRModal]);
  if (!showPRModal) return null;
  return <div className="modal-overlay" onClick={close}>
    <div className="modal rc-record" ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="record-title" onClick={event => event.stopPropagation()}>
      <Icon name="ui_trophy" size={46} />
      <h2 id="record-title">Your longest row yet</h2>
      <p className="rc-record-meters">{formatExactMeters(showPRModal)}</p>
      <p>You’ve never rowed further in one go.</p>
      <button type="button" className="rc-btn is-wide" onClick={close}>Go on</button>
    </div>
  </div>;
}

export function BustedModal() {
  const { showBustedModal, setShowBustedModal } = useApp();

  if (!showBustedModal) return null;

  return (
    <div className="modal-overlay busted-overlay" onClick={() => setShowBustedModal(false)}>
      <div className="busted-modal" onClick={(e) => e.stopPropagation()}>
        <div className="busted-emoji"><Icon name="ui_warning" size={48} /></div>
        <h2 className="busted-title">BUSTED!</h2>
        <p className="busted-subtitle">Nice try, Chinh 😏</p>
        <div className="busted-message">
          <p>We see you trying to mess with the database...</p>
          <p>Your sneaky activities have been logged <Icon name="ui_history" size={16} /></p>
        </div>
        <div className="busted-gif">
          <Icon name="ui_user" size={16} /> Database Integrity Police <Icon name="ui_police" size={16} />
        </div>
        <button className="busted-btn" onClick={() => setShowBustedModal(false)}>
          I'll behave now 😇
        </button>
      </div>
    </div>
  );
}

export function AchievementModal() {
  const {
    showAchievementModal, setShowAchievementModal,
    currentUser, getUserAchievements, getAchievementProgress,
  } = useApp();
  const modalRef = React.useRef(null);

  React.useEffect(() => {
    if (!showAchievementModal) return undefined;
    const previousFocus = document.activeElement;
    const modal = modalRef.current;
    modal?.querySelector('button')?.focus();
    const onKeyDown = event => {
      if (event.key === 'Escape') setShowAchievementModal(null);
      if (event.key !== 'Tab') return;
      const buttons = modal?.querySelectorAll('button:not([disabled]), [href], input, select, textarea, [tabindex="0"]');
      if (!buttons?.length) return;
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => { document.removeEventListener('keydown', onKeyDown); previousFocus?.focus(); };
  }, [showAchievementModal, setShowAchievementModal]);

  if (!showAchievementModal) return null;

  const earned = currentUser ? getUserAchievements(currentUser.uid).find(achievement => achievement.id === showAchievementModal.id) : null;
  const progress = currentUser ? showAchievementModal.progress || getAchievementProgress(currentUser.uid, showAchievementModal) : null;
  const progressPercent = progress ? Math.min(100, Math.max(0, progress.target > 0 ? progress.current / progress.target * 100 : 0)) : 0;
  const savedDate = earned?.unlockedDate || showAchievementModal.unlockedDate;
  const date = savedDate ? (savedDate.toDate ? savedDate.toDate() : new Date(savedDate)) : null;
  const earnedDate = date && Number.isFinite(date.getTime()) ? date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : null;

  return (
    <div className="modal-overlay achievement-showcase-overlay" onClick={() => setShowAchievementModal(null)}>
      <div className={`modal achievement-modal achievement-showcase${earned ? ' is-earned' : ''}`} ref={modalRef} role="dialog" aria-modal="true" aria-labelledby="achievement-title" aria-describedby="achievement-description" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" aria-label="Close achievement details" onClick={() => setShowAchievementModal(null)}>✕</button>

        <div className="achievement-modal-content">
          <div className="achievement-medal-display"><BadgeArtwork achievement={showAchievementModal} size={156} /></div>
          <div className="achievement-classification"><span>{showAchievementModal.category}</span>{showAchievementModal.difficulty && <>{' '}<span>{showAchievementModal.difficulty}</span></>}</div>
          <h2 id="achievement-title">{showAchievementModal.name}</h2>
          <p className="achievement-modal-desc" id="achievement-description">{showAchievementModal.desc}</p>
          {earned ? <div className="achievement-earned-detail"><span className="achievement-earned-label"><Icon name="ui_check" size={16} /> In your collection</span>{earnedDate && <p className="achievement-modal-date">Earned {earnedDate}</p>}</div> : progress ? <div className="achievement-modal-progress">
            <div className="achievement-progress-heading"><span>Your progress</span><strong>{Math.floor(progressPercent)}%</strong></div>
            <div className="achievement-modal-progress-bar" aria-hidden="true"><div className="achievement-modal-progress-fill" style={{ width: `${progressPercent}%` }} /></div>
            <span className="achievement-modal-progress-text">{formatAchievementProgress(showAchievementModal, progress)}</span>
          </div> : <p className="achievement-guest-note">Sign in to track your progress.</p>}
        </div>

        <button className="achievement-modal-close-btn" onClick={() => setShowAchievementModal(null)}>
          Back to rowing
        </button>
      </div>
    </div>
  );
}

export function PhotoModal() {
  const { showPhotoModal, setShowPhotoModal } = useApp();
  const close = () => setShowPhotoModal(null);
  const dialog = useDialog(Boolean(showPhotoModal), close);

  if (!showPhotoModal) return null;

  return (
    <div className="modal-overlay" onClick={close}>
      <div className="modal photo-modal" ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Photo of the monitor" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" aria-label="Close the photo" onClick={close}>✕</button>

        <div className="photo-modal-content">
          <img src={showPhotoModal.url} alt="Row evidence" className="photo-modal-image" />

          <div className="photo-modal-details">
            <p><strong>{showPhotoModal.entry?.user?.name}</strong></p>
            {showPhotoModal.entry?.meters > 0 && <p>{formatExactMeters(showPhotoModal.entry.meters)}</p>}
            <p className="photo-modal-date">
              {new Date(showPhotoModal.entry?.date).toLocaleString()}
            </p>

            {showPhotoModal.entry?.verificationDetails && (
              <div className="photo-modal-verification">
                <p>
                  <span className={`verification-status-badge ${showPhotoModal.entry.verificationStatus}`}>
                    {showPhotoModal.entry.verificationStatus === 'verified' ? <><Icon name="ui_check" size={14} /> Photo verified</> :
                     ['pending', 'pending_review'].includes(showPhotoModal.entry.verificationStatus) ? <><Icon name="ui_pending" size={14} /> Waiting for approval</> :
                     'Not verified'}
                  </span>
                </p>
                {showPhotoModal.entry.verificationDetails.displayType && (
                  <p className="photo-modal-detail">Machine: {showPhotoModal.entry.verificationDetails.displayType}</p>
                )}
                {showPhotoModal.entry.verificationDetails.confidence > 0 && (
                  <p className="photo-modal-detail">Confidence: {showPhotoModal.entry.verificationDetails.confidence}%</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function InstallPrompt() {
  const { showInstallPrompt, isStandalone, isIOS, deferredPrompt, handleInstallClick, dismissInstallPrompt } = useApp();
  if (!showInstallPrompt || isStandalone) return null;
  const canInstall = !isIOS && deferredPrompt;
  return <aside className="rc-install" aria-label="Put Row Crew on your home screen">
    <span><CrewMark /></span>
    <div><strong>Put Row Crew on your home screen</strong>
      <p>{canInstall ? 'It opens like any other app.' : isIOS ? 'Tap the Share button in Safari, then “Add to Home Screen”.' : 'Open the browser menu, then choose “Add to Home Screen”.'}</p>
      <div className="rc-install-actions">
        {canInstall && <button type="button" className="rc-btn is-small" onClick={handleInstallClick}>Install</button>}
        <button type="button" className="rc-btn is-small is-quiet" onClick={dismissInstallPrompt}>{canInstall ? 'Not now' : 'Got it'}</button>
      </div></div>
  </aside>;
}

const releaseDay = date => new Date(`${date}T12:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

export function ChangelogModal() {
  const { showChangelogModal, setShowChangelogModal } = useApp();
  const close = () => setShowChangelogModal(false);
  const dialog = useDialog(showChangelogModal, close);
  if (!showChangelogModal) return null;
  return <div className="modal-overlay" onClick={close}>
    <div className="modal rc-news" ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="news-title" onClick={event => event.stopPropagation()}>
      <button type="button" className="modal-close" aria-label="Close" onClick={close}>✕</button>
      <h2 id="news-title">What’s new</h2>
      <p>You have version {APP_VERSION}.</p>
      {CHANGELOG.slice(0, 2).map(release => <section key={release.version}>
        <h3>{releaseDay(release.date)}<span>Version {release.version}</span></h3>
        <ul>{release.changes.map(change => <li key={change}>{change}</li>)}</ul>
      </section>)}
      <button type="button" className="rc-btn is-wide" onClick={close}>Got it</button>
    </div>
  </div>;
}
