import React from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { useApp } from '../context/AppContext';
import { db } from '../firebase';
import { ROWING_MACHINES, getMachineName, normalizeMachineName, THEMES, THEME_LIST } from '../constants';
import useDialog from '../utils/useDialog';
import { getSummaryYear } from '../utils/yearSummary';
import { CrewAvatar } from './Blade';
import CrewIcon from './CrewIcons';
import './SettingsModal.css';

const USERNAME_HINTS = {
  checking: 'Checking whether it’s free…',
  available: 'It’s free.',
  taken: 'Someone else has this one.',
  invalid: 'At least 3 characters, please.',
};
const machines = popular => ROWING_MACHINES.filter(machine => Boolean(machine.popular) === popular && machine.id !== 'other')
  .map(machine => <option key={machine.id} value={machine.id}>{machine.name}</option>);

function MyRower({ profile, onChange }) {
  const { defaultMachine, customMachineName, lastUsedMachine, lastUsedMachineCustomName } = profile;
  const known = defaultMachine === 'other' && customMachineName ? normalizeMachineName(customMachineName) : null;
  const suggestion = known && known !== 'other' ? ROWING_MACHINES.find(machine => machine.id === known) : null;
  return <section>
    <h3>My rower</h3>
    <p>The machine you usually row on. It helps our AI read your photos.</p>
    <select aria-label="The machine you usually row on" value={defaultMachine || ''}
      onChange={event => onChange({ defaultMachine: event.target.value, customMachineName: event.target.value === 'other' ? customMachineName || null : null })}>
      <option value="">Choose your machine</option>
      <optgroup label="Popular">{machines(true)}</optgroup>
      <optgroup label="More machines">{machines(false)}</optgroup>
      <option value="other">Another machine</option>
    </select>
    {defaultMachine === 'other' && <>
      <input type="text" aria-label="Name of your machine" placeholder="For example: Planet Fitness rower" maxLength={50} value={customMachineName || ''}
        onChange={event => onChange({ customMachineName: event.target.value })} />
      {suggestion && <p className="rc-settings-line">Did you mean {suggestion.name}? <button type="button" className="rc-link"
        onClick={() => onChange({ defaultMachine: suggestion.id, customMachineName: null })}>Use {suggestion.name}</button></p>}
    </>}
    {!defaultMachine && lastUsedMachine && <p className="rc-settings-line">Last time you used {getMachineName(lastUsedMachine, lastUsedMachineCustomName)}. <button type="button" className="rc-link"
      onClick={() => onChange({ defaultMachine: lastUsedMachine, customMachineName: lastUsedMachineCustomName || null })}>Use it from now on</button></p>}
  </section>;
}

export default function SettingsModal() {
  const { showSettingsModal, setShowSettingsModal, setShowAvatarBuilder, userProfile, currentUser, profilePicInputRef, handleProfilePicUpload, isUploadingPhoto,
    newUsername, handleUsernameChange, usernameStatus, currentTheme, setCurrentTheme, setShowSessionHistory, setShowWrapped, setWrappedSlide,
    setShowMonthlyRecap, setMonthlyRecapSlide, handleSignOut, showToast } = useApp();
  const close = () => setShowSettingsModal(false);
  const dialog = useDialog(showSettingsModal, close);
  if (!showSettingsModal) return null;

  const goTo = open => () => { open(); close(); };
  const save = async change => {
    try { await updateDoc(doc(db, 'users', currentUser.uid), change); return true; } catch (error) {
      console.error('Error saving settings:', error);
      showToast('That didn’t save. Please try again.');
      return false;
    }
  };
  const saveUsername = async event => {
    event.preventDefault();
    if (usernameStatus !== 'available' || !newUsername) return;
    if (await save({ username: newUsername.toLowerCase() })) { handleUsernameChange(''); showToast('Username saved.', 'success', 2500); }
  };

  return <div className="modal-overlay" onClick={close}>
    <div className="modal rc-settings" ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="settings-title" onClick={event => event.stopPropagation()}>
      <button type="button" className="modal-close" aria-label="Close settings" onClick={close}>✕</button>
      <h2 id="settings-title">Profile and settings</h2>
      {userProfile && <>
        <section className="rc-settings-you">
          <CrewAvatar user={{ ...userProfile, id: currentUser.uid }} size={76} />
          <div><strong>{userProfile.name}</strong><span>{userProfile.username ? `@${userProfile.username}` : 'No username yet'}</span></div>
          <div className="rc-settings-actions">
            <label className={`rc-btn is-small is-quiet${isUploadingPhoto ? ' is-busy' : ''}`}>
              <input ref={profilePicInputRef} className="rc-sr" type="file" accept="image/*" onChange={handleProfilePicUpload} disabled={isUploadingPhoto} />
              {isUploadingPhoto ? 'Uploading…' : 'Change photo'}</label>
            <button type="button" className="rc-btn is-small is-quiet" onClick={goTo(() => setShowAvatarBuilder(true))}>Draw an avatar</button>
          </div>
        </section>

        <section>
          <h3 id="username-title">Username</h3>
          <form className="rc-settings-username" onSubmit={saveUsername}>
            <span aria-hidden="true">@</span>
            <input type="text" aria-labelledby="username-title" aria-describedby="username-hint" autoCapitalize="none" autoComplete="off" spellCheck="false" maxLength={20}
              placeholder={userProfile.username || 'username'} value={newUsername} onChange={event => handleUsernameChange(event.target.value)} />
            <button type="submit" className="rc-btn is-small" disabled={usernameStatus !== 'available'}>Save</button>
          </form>
          <p id="username-hint" role="status">{USERNAME_HINTS[usernameStatus] || '3 to 20 characters: letters, numbers and _'}</p>
        </section>

        <MyRower profile={userProfile} onChange={save} />

        <section>
          <h3 id="theme-title">Colors</h3>
          <div className="rc-settings-themes" role="group" aria-labelledby="theme-title">{THEME_LIST.map(theme => (
            <button key={theme.id} type="button" aria-pressed={currentTheme === theme.id} onClick={() => setCurrentTheme(theme.id)}>
              <span aria-hidden="true" style={{ background: theme.colors.bgDark }}><i style={{ background: theme.colors.bgCardHover }} /><i style={{ background: theme.colors.accentPrimary }} /></span>
              {theme.name}{currentTheme === theme.id && <CrewIcon name="check" size={17} />}
            </button>))}</div>
          <p>{THEMES[currentTheme]?.description}</p>
        </section>

        <section>
          <h3>Look back</h3>
          <ul className="rc-settings-links">
            <li><button type="button" onClick={goTo(() => setShowSessionHistory(true))}>Your logbook</button></li>
            <li><button type="button" onClick={goTo(() => { setShowMonthlyRecap(true); setMonthlyRecapSlide(0); })}>Last month in rowing</button></li>
            <li><button type="button" onClick={goTo(() => { setShowWrapped(true); setWrappedSlide(0); })}>Your {getSummaryYear()} in rowing</button></li>
          </ul>
        </section>

        <section>
          <h3>Connected apps</h3>
          <label className="rc-settings-switch"><span>Send my rows to BenchOnly</span>
            <input type="checkbox" role="switch" checked={userProfile.syncToBenchOnly || false} onChange={event => save({ syncToBenchOnly: event.target.checked })} /></label>
          <p>New rows are added there as cardio. Your Google e-mail address links the two accounts.</p>
        </section>

        <button type="button" className="rc-link rc-settings-out" onClick={goTo(handleSignOut)}>Sign out</button>
      </>}
    </div>
  </div>;
}
