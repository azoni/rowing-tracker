import React from 'react';
import { useApp } from '../context/AppContext';
import useDialog from '../utils/useDialog';

// The first screen after someone signs in for the first time.
export default function SetupModal() {
  const { showSetupModal, currentUser, displayName, setDisplayName, generateUsernameFromName, handleCreateProfile, handleSignOut } = useApp();
  const dialog = useDialog(showSetupModal);
  if (!showSetupModal) return null;
  const name = displayName.trim();
  return <div className="modal-overlay">
    <form className="modal setup-modal" ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="setup-title" onSubmit={event => { event.preventDefault(); if (name) handleCreateProfile(); }}>
      {currentUser?.photoURL && <img src={currentUser.photoURL} alt="" className="setup-avatar" referrerPolicy="no-referrer" />}
      <h2 id="setup-title">Welcome to Row Crew</h2>
      <p>One question and you’re in the crew.</p>
      <div className="form-group">
        <label htmlFor="setup-name">What should the crew call you?</label>
        <input id="setup-name" type="text" className="name-input" autoComplete="name" value={displayName} onChange={event => setDisplayName(event.target.value)} autoFocus />
        <small className="username-preview">{name ? `Your username will be @${generateUsernameFromName(name) || 'your_name'}` : 'The crew sees this name beside your rows.'}</small>
      </div>
      <button type="submit" className="rc-btn is-wide" disabled={!name}>Join the crew</button>
      <button type="button" className="rc-link" onClick={handleSignOut}>Not now, sign me out</button>
    </form>
  </div>;
}
