import React, { useEffect, useRef, useState } from 'react';
import { DEFAULT_THEME, MILESTONES, getMonthlyProgram } from '../../src/constants';
import { applyTheme } from '../../src/utils/applyTheme';
import { cheerRow } from '../../src/utils/cheer';
import { getBestRowStreak, getMonthlySummary } from '../../src/utils/rowingGoals';
import { getRowWindows } from '../../src/utils/rowWindows';
import { shareCard } from '../../src/utils/shareCard';
import { getYearSummary } from '../../src/utils/yearSummary';
import AdminPanel from '../../src/components/AdminPanel';
import AvatarBuilder from '../../src/components/AvatarBuilder';
import ChallengeDetailModal from '../../src/components/ChallengeDetailModal';
import { CreateChallengeModal, CreateGroupModal, InviteUserModal, JoinGroupModal, ManageMembersModal } from '../../src/components/GroupModals';
import LogbookModal from '../../src/components/LogbookModal';
import MilestoneCelebration from '../../src/components/MilestoneCelebration';
import MonthlyRecapModal from '../../src/components/MonthlyRecapModal';
import RankProgressModal from '../../src/components/RankProgressModal';
import RowCelebration from '../../src/components/RowCelebration';
import SettingsModal from '../../src/components/SettingsModal';
import SetupModal from '../../src/components/SetupModal';
import ShareCardModal from '../../src/components/ShareCardModal';
import { InstallPrompt, PhotoModal, PRModal } from '../../src/components/SmallModals';
import WrappedModal from '../../src/components/WrappedModal';

// The app's other windows, on the same made-up crew. ?open=<name> starts with that one open.
export const WINDOWS = ['settings', 'avatar', 'logbook', 'ranks', 'admin', 'photo', 'saved', 'share', 'record', 'milestone', 'setup',
  'recap', 'year', 'install', 'group-new', 'group-join', 'group-invite', 'group-members', 'challenge-new', 'challenge', 'challenge-time'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function useWindows({ params, now, entries, setEntries, users, userId, userProfile, setAvatar, totalMeters, photoOf, recordAction, setActiveTab }) {
  const wanted = params.get('open');
  const [open, setOpen] = useState(WINDOWS.includes(wanted) ? wanted : null);
  const [slide, setSlide] = useState(Number(params.get('slide')) || 0);
  const [form, setForm] = useState({ displayName: 'Robin', newGroupName: '', newGroupDescription: '', joinGroupCode: '', inviteUsername: '', newUsername: '',
    newChallengeName: '', newChallengeType: 'collective', newChallengeTarget: '', newChallengeStartDate: '', newChallengeEndDate: '', timeTrialTime: '', timeTrialImage: null, adjustedMeters: '', reviewNote: '' });
  const [reviewingEntry, setReviewingEntry] = useState(null);
  // Holidays bring their own colours. ?day=1-1 shows them; without it the preview plays on an ordinary day.
  const [month, dayOfMonth] = (params.get('day') || '1-5').split('-').map(Number);
  const [currentTheme, setCurrentTheme] = useState(params.get('light') === '1' ? 'morning-lake' : DEFAULT_THEME);
  useEffect(() => { applyTheme(currentTheme, new Date(2027, month - 1, dayOfMonth)); }, [currentTheme, month, dayOfMonth]);
  const refs = { shareCardRef: useRef(null), wrappedCardRef: useRef(null), monthlyRecapCardRef: useRef(null), profilePicInputRef: useRef(null) };
  const field = name => ({ [name]: form[name], [`set${name[0].toUpperCase()}${name.slice(1)}`]: value => setForm(previous => ({ ...previous, [name]: value })) });
  const show = (name, data = true) => (open === name ? data : data === true ? false : null);
  const tell = message => recordAction(message, message);
  // One window at a time. Closing one leaves another that was just opened from it alone.
  const setter = name => value => setOpen(current => (value ? name : current === name ? null : current));
  const own = entries.filter(row => row.userId === userId);
  const last = own[0] || { meters: 2000 };
  const group = { id: 'group', name: 'Early Birds', memberIds: Object.keys(users), adminIds: [userId], inviteCode: 'ROW123' };
  const challenge = { id: 'challenge', name: 'December dash', type: 'distance_race', startDate: new Date(now.getFullYear(), now.getMonth(), 1).toISOString(),
    endDate: new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString(), targetDistance: 2000, participants: {} };
  // The last mark the made-up crew has passed.
  const passed = [...MILESTONES].reverse().find(milestone => milestone.meters <= totalMeters) || MILESTONES[0];
  // As in the app: a row that brings the boat past a mark opens the arrival, and a saved row goes through its windows.
  const [record, setRecord] = useState(null);
  const [arrival, setArrival] = useState(null);
  const reached = useRef(null);
  const hasRows = entries.length > 0;
  useEffect(() => {
    if (!hasRows) return;
    if (reached.current !== null && passed.meters > reached.current) setArrival(passed);
    reached.current = passed.meters;
  }, [hasRows, passed]);
  const celebrate = meters => {
    if (own.length && meters > Math.max(...own.map(row => row.meters))) setRecord(meters);
    cheerRow();
    setOpen('saved');
  };
  const crew = Object.values(users).filter(user => user.totalMeters > 0).sort((a, b) => b.totalMeters - a.totalMeters);

  const getMonthlyRecapStats = (uid, month, year) => {
    const summary = getMonthlySummary({ entries, users, userId: uid, date: new Date(year, month, 1) });
    const next = getMonthlyProgram(new Date(year, month + 1, 1));
    const rows = summary.userEntries;
    const base = { monthName: MONTHS[month], year, nextMonthName: MONTHS[(month + 1) % 12], nextThrowdown: next.throwdown, nextChallenge: next.challenge };
    if (!rows.length) return { ...base, hasData: false };
    const sum = key => rows.reduce((total, row) => total + (row[key] || 0), 0);
    const best = Math.max(...rows.map(row => row.meters));
    return { ...base, hasData: true, throwdown: summary.throwdown, throwdownCurrent: summary.current, throwdownComplete: summary.complete, throwdownPct: summary.pct,
      challenge: summary.challenge, challengeLeaderboard: summary.leaderboard.slice(0, 3), userChallengeRank: summary.userRank, userChallengeScore: summary.userScore,
      totalMeters: sum('meters'), sessionCount: rows.length, totalTime: sum('time'), totalCalories: sum('calories'), bestSingleRow: best,
      bestSingleRowDate: new Date(rows.find(row => row.meters === best).date), uniqueDaysRowed: new Set(rows.map(row => new Date(row.date).toDateString())).size,
      avgMetersPerSession: Math.round(sum('meters') / rows.length), bestStreak: getBestRowStreak(rows),
      comparison: { prevMonthName: MONTHS[(month + 11) % 12], metersDelta: 6200, metersDeltaPct: 24, sessionsDelta: 2, sessionsDeltaPct: 25, prevMeters: sum('meters') - 6200, prevSessions: rows.length - 2 } };
  };
  const getWrappedStats = uid => getYearSummary({ entries, users, userId: uid, now });

  const value = {
    ...refs, ...Object.keys(form).reduce((all, name) => ({ ...all, ...field(name) }), {}),
    showSettingsModal: show('settings'), setShowSettingsModal: setter('settings'), currentTheme, setCurrentTheme,
    usernameStatus: null, setUsernameStatus: () => {}, handleUsernameChange: text => setForm(previous => ({ ...previous, newUsername: text })), handleProfilePicUpload: () => tell('Your photo stays on your phone: nothing is uploaded here.'), isUploadingPhoto: false,
    showAvatarBuilder: show('avatar'), setShowAvatarBuilder: setter('avatar'), saveAvatar: avatar => { setAvatar(avatar); recordAction('Avatar saved locally'); },
    showSessionHistory: show('logbook'), setShowSessionHistory: setter('logbook'), handleDeleteEntry: id => { setEntries(previous => previous.filter(row => row.id !== id)); recordAction(`Delete row ${id}`); }, deletingEntryId: null,
    showRankProgressModal: show('ranks'), setShowRankProgressModal: setter('ranks'),
    showAdminPanel: show('admin'), setShowAdminPanel: setter('admin'), loadPendingReviews: () => {}, adminStats: { verified: entries.filter(row => row.verificationStatus === 'verified').length, pending: entries.filter(row => row.verificationStatus === 'pending_review').length, rejected: entries.filter(row => row.verificationStatus === 'rejected').length }, reviewingEntry, setReviewingEntry,
    pendingReviews: entries.filter(row => ['pending', 'pending_review'].includes(row.verificationStatus)).slice(0, 3)
      .map(row => ({ ...row, userName: users[row.userId]?.name, imageUrl: photoOf(row), verificationDetails: { reason: 'Looks good, but the photo is a little blurry', extractedMeters: row.meters, confidence: 71, flags: [] } })),
    handleReviewEntry: (id, decision) => {
      setEntries(previous => previous.map(row => (row.id === id ? { ...row, verificationStatus: decision === 'approve' ? 'verified' : 'rejected' } : row)));
      recordAction(`${decision} ${id}`); setReviewingEntry(null);
    },
    showPhotoModal: show('photo', { url: photoOf(last), entry: { ...last, user: userProfile, verificationDetails: { displayType: 'Concept2 PM5', confidence: 96 } } }), setShowPhotoModal: setter('photo'),
    ...getRowWindows({ isSaving: open === 'saved', record: show('record', last.meters) || record, arrival: show('milestone', passed) || arrival, share: open === 'share' }),
    handleCloseShare: () => { setOpen(null); setActiveTab('leaderboard'); }, shareImageUrl: last.verificationStatus === 'unverified' ? null : photoOf(last), lastSessionMeters: last.meters, lastSessionTotalMeters: userProfile?.totalMeters || 0, linkCopied: false, isCopying: false, handleCopyLink: () => shareCard(refs.shareCardRef.current, { file: 'preview.png', title: 'Preview', text: 'Preview', showToast: tell }),
    setShowPRModal: () => { setRecord(null); if (open === 'record') setOpen(null); }, setRecentMilestone: () => { setArrival(null); if (open === 'milestone') setOpen(null); },
    showSetupModal: show('setup'), generateUsernameFromName: name => name.toLowerCase().replace(/[^a-z0-9]+/g, '_'), handleCreateProfile: () => { recordAction('Profile created locally'); setOpen(null); },
    showMonthlyRecap: show('recap'), setShowMonthlyRecap: setter('recap'), monthlyRecapSlide: slide, setMonthlyRecapSlide: setSlide, monthlyRecapMonth: null, setMonthlyRecapMonth: () => {}, getMonthlyRecapStats,
    showWrapped: show('year'), setShowWrapped: setter('year'), wrappedSlide: slide, setWrappedSlide: setSlide, getWrappedStats, showToast: tell,
    showInstallPrompt: open === 'install', isStandalone: false, isIOS: params.get('ios') === '1', deferredPrompt: {}, handleInstallClick: () => setOpen(null), dismissInstallPrompt: () => setOpen(null),
    showCreateGroupModal: show('group-new'), setShowCreateGroupModal: setter('group-new'), showJoinGroupModal: show('group-join'), setShowJoinGroupModal: setter('group-join'),
    showInviteUserModal: show('group-invite'), setShowInviteUserModal: setter('group-invite'), showManageMembersModal: show('group-members'), setShowManageMembersModal: setter('group-members'),
    showCreateChallengeModal: show('challenge-new'), setShowCreateChallengeModal: setter('challenge-new'), showChallengeDetail: show('challenge', challenge), setShowChallengeDetail: setter('challenge'),
    showTimeTrialModal: show('challenge-time', challenge), setShowTimeTrialModal: setter('challenge-time'), groupError: '', searchUsers: () => [], isCreatingGroup: false, isJoiningGroup: false, isCreatingChallenge: false, isSubmittingTimeTrial: false,
    handleCreateGroup: () => {}, handleJoinGroup: () => {}, handleRemoveAdmin: () => {}, handleTransferAdmin: () => {}, handleRemoveMember: () => {}, handleCreateChallenge: () => {}, handleSubmitTimeTrial: () => {},
    getChallengeLeaderboard: () => crew.slice(0, 5).map(user => ({ userId: user.id, user, totalMeters: Math.round(user.totalMeters / 5) })),
    // A group is only chosen while one of its windows is open: the real app shows no group picker at the moment.
    ...(open?.startsWith('group-') || open?.startsWith('challenge') ? { selectedGroupId: group.id, getSelectedGroup: () => group, isGroupAdmin: () => true } : {}),
  };
  const windows = <>
    <SettingsModal /><AvatarBuilder /><ChallengeDetailModal /><LogbookModal /><RankProgressModal /><AdminPanel /><PhotoModal /><ShareCardModal /><PRModal /><SetupModal />
    <MonthlyRecapModal /><WrappedModal /><InstallPrompt /><CreateGroupModal /><JoinGroupModal /><InviteUserModal /><ManageMembersModal /><CreateChallengeModal />
    {open === 'saved' && <RowCelebration meters={last.meters} user={userProfile} onComplete={() => { if (params.get('stay') !== '1') setOpen('share'); }} />}
    <MilestoneCelebration />
  </>;
  return { value, windows, open, setOpen, celebrate };
}
