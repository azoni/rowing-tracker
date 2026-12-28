import React from 'react';
import { useApp } from '../context/AppContext';
import { formatMeters, formatTime } from '../utils';
import Icon from './Icon';
import './GroupDetails.css';

// Shown on the crew page while a group is selected.
export default function GroupDetails() {
  const {
    currentUser, selectedGroupId, getSelectedGroup, isGroupAdmin, challenges,
    getChallengeStatus, getChallengeProgress,
    setShowChallengeDetail, setShowCreateChallengeModal,
    setShowManageMembersModal, setShowInviteUserModal,
    handleLeaveGroup,
  } = useApp();
  if (!selectedGroupId || !getSelectedGroup()) return null;

  return (
    <details className="group-info-section">
      <summary className="crew-log-group-summary">Group details & challenges<span>{getSelectedGroup().name}</span></summary>
      <div className="group-header-card">
        <div className="group-header-top">
          <div className="group-header-info">
            <h3>{getSelectedGroup()?.name}</h3>
            {getSelectedGroup()?.description && (
              <p className="group-description">{getSelectedGroup().description}</p>
            )}
          </div>
        </div>
        <div className="group-header-bottom">
          <div className="group-meta">
            <span><Icon name="ui_users" size={14} /> {getSelectedGroup()?.memberIds?.length || 0} members</span>
            <span className="group-code">Code: {getSelectedGroup()?.inviteCode}</span>
          </div>
          <div className="group-header-actions">
            {isGroupAdmin(selectedGroupId) && (
              <>
                <button className="group-action-btn" onClick={() => setShowManageMembersModal(true)} title="Manage Members"><Icon name="ui_settings" size={14} /> Manage</button>
                <button className="group-action-btn" onClick={() => setShowInviteUserModal(true)} title="Invite User"><Icon name="ui_plus" size={14} /> Invite</button>
                <button className="group-action-btn primary" onClick={() => setShowCreateChallengeModal(true)}><Icon name="ui_plus" size={14} /> Challenge</button>
              </>
            )}
            <button
              className="group-action-btn danger"
              onClick={() => {
                if (window.confirm('Are you sure you want to leave this group?')) {
                  handleLeaveGroup(selectedGroupId);
                }
              }}
            >Leave</button>
          </div>
        </div>
      </div>

      {/* Active Challenges */}
      {challenges.length > 0 && (
        <div className="challenges-section">
          <h4>Challenges</h4>
          <div className="challenges-list">
            {challenges.map(challenge => {
              const status = getChallengeStatus(challenge);
              const progress = getChallengeProgress(challenge);
              return (
                <button
                  key={challenge.id}
                  className={`challenge-card challenge-${status}`}
                  onClick={() => setShowChallengeDetail(challenge)}
                >
                  <div className="challenge-card-header">
                    <span className="challenge-type-icon">
                      {challenge.type === 'collective' && <Icon name="ui_target" size={16} />}
                      {challenge.type === 'collective_calories' && <Icon name="ui_bolt" size={16} />}
                      {challenge.type === 'time_trial' && <Icon name="ui_records" size={16} />}
                      {challenge.type === 'distance_race' && <Icon name="ui_streak" size={16} />}
                      {challenge.type === 'total_time' && <Icon name="ui_timer" size={16} />}
                      {challenge.type === 'calories' && <Icon name="ui_fire" size={16} />}
                      {challenge.type === 'streak' && <Icon name="ui_streak" size={16} />}
                      {challenge.type === 'sessions' && <Icon name="ui_calendar" size={16} />}
                    </span>
                    <span className="challenge-name">{challenge.name}</span>
                    <span className={`challenge-status-badge ${status}`}>
                      {status === 'active' && <><Icon name="ui_check" size={12} /> Active</>}
                      {status === 'upcoming' && <><Icon name="ui_pending" size={12} /> Upcoming</>}
                      {status === 'completed' && <><Icon name="ui_success" size={12} /> Done</>}
                    </span>
                  </div>
                  {(challenge.type === 'collective' || challenge.type === 'collective_calories') && progress && (
                    <div className="challenge-progress">
                      <div className="challenge-progress-bar">
                        <div className="challenge-progress-fill" style={{ width: `${progress.percentage}%` }} />
                      </div>
                      <div className="challenge-progress-text">
                        {challenge.type === 'collective_calories'
                          ? `${progress.current.toLocaleString()} / ${progress.target.toLocaleString()} cal`
                          : `${formatMeters(progress.current)} / ${formatMeters(progress.target)}`
                        }
                      </div>
                    </div>
                  )}
                  {challenge.type === 'time_trial' && (
                    <div className="challenge-time-trial-info">
                      <span>{challenge.targetDistance}m time trial</span>
                      {challenge.participants?.[currentUser?.uid] && (
                        <span className="your-time">Your best: {formatTime(challenge.participants[currentUser.uid].bestTime)}</span>
                      )}
                    </div>
                  )}
                  {(challenge.type === 'total_time' || challenge.type === 'calories') && (
                    <div className="challenge-type-info">
                      {challenge.type === 'total_time' && 'Most total time rowed wins'}
                      {challenge.type === 'calories' && 'Most calories burned wins'}
                    </div>
                  )}
                  <div className="challenge-dates">
                    {new Date(challenge.startDate).toLocaleDateString()} - {new Date(challenge.endDate).toLocaleDateString()}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {challenges.length === 0 && isGroupAdmin(selectedGroupId) && (
        <div className="no-challenges">
          <p>No challenges yet!</p>
          <button className="create-first-challenge-btn" onClick={() => setShowCreateChallengeModal(true)}>Create First Challenge</button>
        </div>
      )}
    </details>
  );
}
