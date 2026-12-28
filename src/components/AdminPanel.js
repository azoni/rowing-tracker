import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { collection, query, where, orderBy, limit, getDocs, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { MONTH_NAMES, getMonthlyProgram } from '../constants';
import { formatTimeDisplay } from '../utils';
import { firstName, formatExactMeters, formatGoal, plural } from '../utils/distance';
import useDialog from '../utils/useDialog';
import './AdminPanel.css';

const PHOTO_STATUS = { verified: 'verified', pending: 'waiting', pending_review: 'waiting', rejected: 'not approved' };

function AdminPanel() {
  const {
    showAdminPanel, setShowAdminPanel,
    isAdmin, adminStats, users,
    pendingReviews, loadPendingReviews,
    reviewingEntry, setReviewingEntry,
    adjustedMeters, setAdjustedMeters,
    reviewNote, setReviewNote,
    handleReviewEntry, setShowPhotoModal,
    setShowMonthlyRecap, setMonthlyRecapSlide, setMonthlyRecapMonth,
  } = useApp();

  const [photoEntries, setPhotoEntries] = useState([]);
  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const [showPhotos, setShowPhotos] = useState(false);
  const [recalcStatus, setRecalcStatus] = useState(null);
  const close = () => setShowAdminPanel(false);
  const dialog = useDialog(Boolean(showAdminPanel && isAdmin), close);

  const recalcStats = async () => {
    setRecalcStatus('Counting…');
    try {
      const usersSnap = await getDocs(collection(db, 'users'));
      const fixed = [];
      for (const userDoc of usersSnap.docs) {
        const uid = userDoc.id;
        const entriesSnap = await getDocs(query(collection(db, 'entries'), where('userId', '==', uid)));
        const nonTest = entriesSnap.docs.filter(d => !d.data().isTest);
        let totalMeters = 0, totalTime = 0, totalCalories = 0;
        nonTest.forEach(e => { const d = e.data(); totalMeters += d.meters || 0; totalTime += d.time || 0; totalCalories += d.calories || 0; });
        const old = userDoc.data();
        if (old.totalMeters !== totalMeters || old.uploadCount !== nonTest.length) {
          await updateDoc(doc(db, 'users', uid), { totalMeters, uploadCount: nonTest.length, totalTime, totalCalories });
          fixed.push(`${old.name} from ${formatExactMeters(old.totalMeters)} to ${formatExactMeters(totalMeters)}`);
        }
      }
      setRecalcStatus(fixed.length > 0 ? `Corrected ${fixed.join(', ')}.` : 'Every total was already right.');
      setTimeout(() => setRecalcStatus(null), 5000);
    } catch (e) {
      setRecalcStatus('Error: ' + e.message);
    }
  };

  const loadPhotos = async () => {
    setLoadingPhotos(true);
    try {
      // Get entries that have images (feedback images + entry images)
      const entriesSnap = await getDocs(
        query(collection(db, 'entries'), where('imageUrl', '!=', null), orderBy('imageUrl'), orderBy('createdAt', 'desc'), limit(50))
      );
      const feedbackSnap = await getDocs(
        query(collection(db, 'ai_feedback'), where('imageUrl', '!=', null), orderBy('imageUrl'), orderBy('createdAt', 'desc'), limit(50))
      );
      const photos = [];
      entriesSnap.docs.forEach(d => {
        const data = d.data();
        if (data.imageUrl) {
          photos.push({ id: d.id, type: 'entry', imageUrl: data.imageUrl, meters: data.meters, status: data.verificationStatus, userId: data.userId, date: data.date, isTest: data.isTest });
        }
      });
      feedbackSnap.docs.forEach(d => {
        const data = d.data();
        if (data.imageUrl) {
          photos.push({ id: d.id, type: 'feedback', imageUrl: data.imageUrl, userId: data.userId, aiMeters: data.aiExtracted?.meters, userMeters: data.userConfirmed?.meters, confidence: data.aiExtracted?.confidence });
        }
      });
      setPhotoEntries(photos);
    } catch (e) {
      console.error('Error loading photos:', e);
    }
    setLoadingPhotos(false);
  };

  if (!showAdminPanel || !isAdmin) return null;

  const now = new Date();
  const months = Array.from({ length: 12 }, (_, month) => getMonthlyProgram(new Date(now.getFullYear(), month, 1)));
  const cancelReview = () => { setReviewingEntry(null); setAdjustedMeters(''); setReviewNote(''); };

  return (
    <div className="modal-overlay" onClick={close}>
      <div className="modal rc-admin" ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="admin-title" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" aria-label="Close the admin panel" onClick={close}>✕</button>
        <h2 id="admin-title">Admin</h2>

        {/* What needs a decision comes first. */}
        <section>
          <div className="rc-section-head"><h3>{pendingReviews.length ? `${plural(pendingReviews.length, 'row')} waiting for you` : 'Nothing is waiting'}</h3>
            <button type="button" className="rc-link" onClick={loadPendingReviews}>Check again</button></div>
          {adminStats && <p>So far: {adminStats.verified} verified, {adminStats.pending} waiting, {adminStats.rejected} not approved.</p>}
          {pendingReviews.length > 0 && <ul className="rc-admin-waiting">{pendingReviews.map(entry => {
            const seen = entry.verificationDetails || {};
            return <li key={entry.id}>
              <div className="rc-admin-row">
                {entry.imageUrl && <button type="button" aria-label={`Open the photo from ${entry.userName}`} onClick={() => setShowPhotoModal({ url: entry.imageUrl, entry })}><img src={entry.imageUrl} alt="" /></button>}
                <div><strong>{entry.userName} rowed {formatExactMeters(entry.meters)}</strong>
                  <span>{new Date(entry.date).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span>
                  {(entry.time > 0 || entry.calories > 0) && <span>{[entry.time > 0 && `in ${formatTimeDisplay(entry.time)}`, entry.calories > 0 && `${entry.calories} calories`].filter(Boolean).join(', ')}</span>}
                  {entry.sessionType && entry.sessionType !== 'free_row' && <span>Kind of row: {entry.sessionType.replace('_', ' ')}</span>}</div>
              </div>
              <p>{seen.extractedMeters ? `Our AI read ${formatExactMeters(seen.extractedMeters)}` : 'Our AI couldn’t read the distance'}{seen.confidence > 0 && ` and is ${seen.confidence}% sure`}.{seen.reason && ` ${seen.reason}`}{seen.flags?.length > 0 && ` Flags: ${seen.flags.join(', ')}.`}</p>
              {reviewingEntry === entry.id ? <div className="rc-admin-review">
                <label>Correct the meters, if needed<input type="number" inputMode="numeric" placeholder={String(entry.meters)} value={adjustedMeters} onChange={(e) => setAdjustedMeters(e.target.value)} /></label>
                <label>A note, if you like<input type="text" value={reviewNote} onChange={(e) => setReviewNote(e.target.value)} /></label>
                <div className="rc-admin-actions">
                  <button type="button" className="rc-btn is-small" onClick={() => handleReviewEntry(entry.id, 'approve')}>Approve</button>
                  <button type="button" className="rc-btn is-small is-quiet" onClick={() => handleReviewEntry(entry.id, 'reject')}>Don’t approve</button>
                  <button type="button" className="rc-link" onClick={cancelReview}>Cancel</button>
                </div>
              </div> : <button type="button" className="rc-btn is-small is-quiet" onClick={() => { cancelReview(); setReviewingEntry(entry.id); }}>Decide</button>}
            </li>;
          })}</ul>}
        </section>

        <section>
          <h3>Tools</h3>
          <div className="rc-admin-actions">
            <button type="button" className="rc-btn is-small is-quiet" onClick={recalcStats}>Recount all totals</button>
            <button type="button" className="rc-btn is-small is-quiet" onClick={() => { setMonthlyRecapMonth({ month: now.getMonth(), year: now.getFullYear() }); setShowMonthlyRecap(true); setMonthlyRecapSlide(0); }}>Preview this month’s recap</button>
          </div>
          {recalcStatus && <p role="status">{recalcStatus}</p>}
        </section>

        <section>
          <div className="rc-section-head"><h3>Photos</h3>
            <button type="button" className="rc-link" onClick={() => { setShowPhotos(true); loadPhotos(); }}>{loadingPhotos ? 'Loading…' : showPhotos ? 'Load again' : 'Show the latest'}</button></div>
          {showPhotos && !loadingPhotos && photoEntries.length === 0 && <p>No photos found.</p>}
          {showPhotos && photoEntries.length > 0 && <div className="rc-admin-photos">{photoEntries.map(photo => (
            <button type="button" key={photo.id} className={photo.isTest ? 'is-test' : ''} onClick={() => setShowPhotoModal({ url: photo.imageUrl, entry: photo })}>
              <img src={photo.imageUrl} alt="" loading="lazy" />
              <span><strong>{firstName(users[photo.userId])}</strong>
                {photo.type === 'entry' ? `${formatExactMeters(photo.meters)}, ${PHOTO_STATUS[photo.status] || 'by hand'}${photo.isTest ? ', test' : ''}`
                  : `AI read ${photo.aiMeters ? formatExactMeters(photo.aiMeters) : 'nothing'}, corrected to ${photo.userMeters ? formatExactMeters(photo.userMeters) : 'nothing'}`}</span>
            </button>))}</div>}
        </section>

        <section>
          <h3>The year’s throwdowns and challenges</h3>
          <ol className="rc-admin-year">{months.map((program, month) => <li key={MONTH_NAMES[month]} className={month === now.getMonth() ? 'is-now' : ''}>
            <span>{MONTH_NAMES[month].slice(0, 3)}{month === now.getMonth() && <small>now</small>}</span>
            <div><strong>{program.throwdown.label}</strong><small>{program.throwdown.description || `${formatGoal(program.throwdown, 0).split(' of ')[1]} in the month`}</small>
              <strong>{program.challenge.label}</strong><small>{program.challenge.description}</small></div>
          </li>)}</ol>
        </section>
      </div>
    </div>
  );
}

export default AdminPanel;
