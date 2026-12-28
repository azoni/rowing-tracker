import React from 'react';
import { useApp } from '../context/AppContext';
import AvatarOrPhoto from './Avatar';
import CrewIcon from './CrewIcons';
import './AppNavigation.css';

export default function AppNavigation() {
  const { currentUser, userProfile, activeTab, setActiveTab, setShowLogModal } = useApp();
  const signedIn = Boolean(currentUser && userProfile);
  const go = tab => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  const tab = (id, label, icon) => <button key={id} type="button" className={`crew-nav-item ${activeTab === id ? 'is-active' : ''}`}
    aria-current={activeTab === id ? 'page' : undefined} onClick={() => go(id)}>{icon}<span>{label}</span></button>;

  return <nav className="crew-nav" aria-label="Main navigation">
    {signedIn && tab('home', 'Home', <CrewIcon name="home" size={23} />)}
    {tab('feed', 'Activity', <CrewIcon name="activity" size={23} />)}
    {signedIn && <button type="button" className="crew-nav-log" onClick={() => setShowLogModal(true)}><span><CrewIcon name="plus" size={22} /></span>Log a row</button>}
    {tab('leaderboard', 'Crew', <CrewIcon name="crew" size={23} />)}
    {signedIn ? tab('more', 'You', <span className="crew-nav-you" aria-hidden="true"><AvatarOrPhoto user={userProfile} size={23} /></span>)
      : tab('more', 'Badges', <CrewIcon name="medal" size={23} />)}
  </nav>;
}
