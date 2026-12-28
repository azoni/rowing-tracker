import React, { useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { formatTimeAgo } from '../utils';
import { getActiveHoliday } from '../constants';
import { getWaitingRows } from '../utils/crewFeed';
import { plural } from '../utils/distance';
import CrewIcon from './CrewIcons';
import { CrewMark } from './CrewIdentity';
import './ProgressAndCrew.css';
import './CrewExperience.css';

function Header() {
  const {
    currentUser, userProfile, isAdmin, entries,
    showNotifications, setShowNotifications,
    notifications, unreadNotificationCount,
    markAllNotificationsRead, markNotificationRead,
    setExpandedComments, setActiveTab,
    setShowAdminPanel, loadPendingReviews,
    handleSignIn,
  } = useApp();
  const notificationButton = useRef(null);
  const waiting = isAdmin ? getWaitingRows(entries).length : 0;
  useEffect(() => {
    if (!showNotifications) return undefined;
    const closeOnEscape = event => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setShowNotifications(false);
      notificationButton.current?.focus();
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [showNotifications, setShowNotifications]);

  return (
    <header className="header crew-header">
      <a className="crew-skip-link" href="#crew-main">Skip to content</a>
      <div className="header-top">
        <div className="crew-wordmark"><CrewMark /><div><h1>Row Crew</h1><p className="crew-wordmark-caption">Every stroke, together.</p></div></div>
        <div className="user-menu">
          {currentUser && userProfile ? (
            <>
              {isAdmin && (
                <button
                  className="admin-btn-header"
                  onClick={() => { setShowAdminPanel(true); loadPendingReviews(); }}
                  title="Admin Panel"
                  aria-label={`Open admin panel${waiting ? `, ${plural(waiting, 'row')} waiting for approval` : ''}`}
                >
                  <CrewIcon name="shield" size={21} />
                  {waiting > 0 && <span className="notification-badge">{waiting > 99 ? '99+' : waiting}</span>}
                </button>
              )}

              {/* Notification bell */}
              <div className="notification-wrapper">
                <button
                  className={`notification-btn ${showNotifications ? 'active' : ''}`}
                  ref={notificationButton}
                  onClick={() => setShowNotifications(!showNotifications)}
                  title="Notifications"
                  aria-label={`Notifications${unreadNotificationCount ? `, ${unreadNotificationCount} unread` : ''}`}
                  aria-expanded={showNotifications}
                  aria-controls="crew-notifications"
                >
                  <CrewIcon name="bell" size={21} />
                  {unreadNotificationCount > 0 && (
                    <span className="notification-badge">{unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}</span>
                  )}
                </button>

                {showNotifications && (
                  <>
                    <div className="notification-backdrop" onClick={() => setShowNotifications(false)} />
                    <div className="notification-dropdown" id="crew-notifications" aria-label="Notifications">
                      <div className="notification-header">
                        <span>Notifications</span>
                        {unreadNotificationCount > 0 && (
                          <button onClick={markAllNotificationsRead}>Mark all read</button>
                        )}
                      </div>
                      <div className="notification-list">
                        {notifications.length === 0 ? (
                          <div className="notification-empty">No notifications yet</div>
                        ) : (
                          notifications.slice(0, 20).map(notif => {
                            const notifDate = notif.createdAt?.toDate ? notif.createdAt.toDate() : new Date(notif.createdAt);
                            return (
                              <button
                                key={notif.id}
                                className={`notification-item ${!notif.read ? 'unread' : ''}`}
                                onClick={() => {
                                  markNotificationRead(notif.id);
                                  setExpandedComments(prev => ({ ...prev, [notif.targetId]: true }));
                                  setActiveTab('feed');
                                  setShowNotifications(false);
                                }}
                              >
                                <div className="notification-content">
                                  <span className="notification-from">{notif.fromUserName}</span>
                                  <span className="notification-action">
                                    {notif.type === 'reply' ? ' replied: ' : ' commented: '}
                                  </span>
                                  <span className="notification-text">"{notif.commentText}"</span>
                                </div>
                                <div className="notification-time">{formatTimeAgo(notifDate)}</div>
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </>
          ) : (
            <button className="rc-btn is-small" onClick={handleSignIn}>Sign in</button>
          )}
        </div>
      </div>
      {(() => {
        const holiday = getActiveHoliday();
        if (!holiday) return null;
        return <div className="holiday-banner">{holiday.banner}</div>;
      })()}
    </header>
  );
}

export default Header;
