import React from 'react';
import { useApp } from '../context/AppContext';
import { calculatePace, formatTimeDisplay } from '../utils';
import { formatExactMeters, plural } from '../utils/distance';
import { getAnalyticsDate } from '../utils/rowingAnalytics';
import useDialog from '../utils/useDialog';
import CrewIcon from './CrewIcons';
import './LogbookModal.css';

const WAITING = 'Waiting for approval, not counted yet';
const STATUS = { verified: 'Photo verified', pending: WAITING, pending_review: WAITING, rejected: 'Not approved, not counted' };
const dayOf = date => date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', ...(date.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) });

// One line of the logbook: when and how it was entered, then how far and how fast.
export const LogbookRow = ({ row, children }) => <li>
  <span>{dayOf(getAnalyticsDate(row.date))}<small>{STATUS[row.verificationStatus] || 'Entered by hand'}</small></span>
  <span><strong>{formatExactMeters(row.meters)}</strong><small>{Number(row.time) > 0 ? `${formatTimeDisplay(Number(row.time))} at ${calculatePace(Number(row.meters), Number(row.time))}` : 'No time'}</small></span>
  {children}
</li>;

export default function LogbookModal() {
  const { showSessionHistory, setShowSessionHistory, currentUser, getUserSessionHistory, handleDeleteEntry, deletingEntryId } = useApp();
  const close = () => setShowSessionHistory(false);
  const dialog = useDialog(showSessionHistory && Boolean(currentUser), close);
  if (!showSessionHistory || !currentUser) return null;
  const rows = getUserSessionHistory(currentUser.uid);
  return <div className="modal-overlay" onClick={close}>
    <div className="modal rc-logbook-all" ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="logbook-all-title" onClick={event => event.stopPropagation()}>
      <button type="button" className="modal-close" aria-label="Close your logbook" onClick={close}>✕</button>
      <h2 id="logbook-all-title">Your logbook</h2>
      <p>{rows.length ? `${plural(rows.length, 'row')}, newest first. Paces are per 500 m.` : 'Still empty. Your first row will be the first line here.'}</p>
      {rows.length > 0 && <ul className="rc-logbook-rows">{rows.map(row => <LogbookRow key={row.id} row={row}>
        <button type="button" className="rc-logbook-delete" aria-label={`Delete ${formatExactMeters(row.meters)} from ${dayOf(getAnalyticsDate(row.date))}`}
          onClick={() => handleDeleteEntry(row.id, row.meters)} disabled={deletingEntryId === row.id}><CrewIcon name="bin" size={20} /></button>
      </LogbookRow>)}</ul>}
    </div>
  </div>;
}
