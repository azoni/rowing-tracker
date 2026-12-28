import React, { act } from 'react';
import { useApp } from '../context/AppContext';
import { ACHIEVEMENTS } from '../constants';
import { CREW_STOPS } from '../constants/crewJourney';
import { createScreen, plain } from '../testing/screen';
import ActivityFeed from './ActivityFeed';

jest.mock('../context/AppContext', () => ({ useApp: jest.fn() }));
jest.mock('./Avatar', () => () => <span aria-hidden="true" />);

let screen;
let context;
let items;
const now = new Date(2026, 9, 15, 12); // a Thursday; the week began on the 12th
const alex = { id: 'rower-a', name: 'Alex Rivera', totalMeters: 25000 };
const at = (day, hour = 10) => new Date(2026, 9, day, hour).toISOString();
const row = (id, extra = {}) => ({ id, userId: alex.id, user: alex, type: 'row', meters: 2000, time: 480, date: at(15), verificationStatus: 'verified', ...extra });
const badge = (id, achievements, extra = {}) => ({ id, userId: alex.id, user: alex, type: 'achievement', achievement: achievements[0], achievements, date: at(15, 11), ...extra });
const render = () => screen.render(<ActivityFeed />);
const stories = () => screen.all('article');

beforeEach(() => {
  jest.useFakeTimers('modern');
  jest.setSystemTime(now);
  screen = createScreen();
  items = [row('actual-session')];
  context = {
    currentUser: { uid: 'me' }, users: { [alex.id]: alex, me: { name: 'Me Myself' } }, isAdmin: false, isLoading: false,
    deleteActivity: jest.fn(), selectedGroupId: null, getSelectedGroup: jest.fn(),
    feedSearchQuery: '', feedTypeFilter: 'all', feedPage: 1, getActivityFeed: jest.fn(() => ({ items, total: items.length, hasMore: false })),
    handleSignIn: jest.fn(), setShowUserProfileModal: jest.fn(), setShowLogModal: jest.fn(),
    showReactionPicker: null, REACTION_EMOJIS: ['👏', '🔥'], getReactionCounts: jest.fn(() => ({})), hasUserReacted: jest.fn(() => false),
    toggleReaction: jest.fn().mockResolvedValue(undefined), expandedComments: {}, getItemComments: jest.fn(() => []),
    newComment: {}, replyingTo: {}, addComment: jest.fn().mockResolvedValue(undefined), deleteComment: jest.fn(),
    get entries() { return items; },
  };
  ['feedSearchQuery', 'feedTypeFilter', 'feedPage', 'showReactionPicker', 'expandedComments', 'newComment', 'replyingTo'].forEach(name => {
    context[`set${name[0].toUpperCase()}${name.slice(1)}`] = jest.fn(value => {
      context[name] = typeof value === 'function' ? value(context[name]) : value;
      screen.render(<ActivityFeed />);
    });
  });
  useApp.mockImplementation(() => context);
});
afterEach(() => { screen.remove(); jest.useRealTimers(); jest.restoreAllMocks(); });

test('a story is one sentence, with time, pace, machine and how it was checked under it', () => {
  items = [row('verified', { machineType: 'other', machineCustomName: 'Boathouse erg', sessionType: 'distance' }), row('manual', { time: null, verificationStatus: 'unverified' }),
    row('pending', { verificationStatus: 'pending_review' }), row('rejected', { verificationStatus: 'rejected' }), row('broken', { meters: 'NaN' }), row('own', { userId: 'me', user: { id: 'me', name: 'Me Myself' } })];
  render();
  expect(stories().map(story => story.getAttribute('aria-label').replace(/\s/g, ' '))).toEqual(['Alex Rivera rowed 2,000 m', 'Alex Rivera rowed 2,000 m', 'Alex Rivera rowed 2,000 m',
    'Alex Rivera rowed 2,000 m', 'Alex Rivera rowed an unknown distance', 'You rowed 2,000 m']);
  expect(stories().map(story => story.querySelector('.rc-story-pace') && plain(story.querySelector('.rc-story-pace'))).slice(0, 2)).toEqual(['8:00 at 2:00.0 per 500 m', null]);
  expect(plain(stories()[0].querySelector('.rc-story-meta'))).toBe('2h ago Set distance on Boathouse erg Photo verified');
  expect(stories().map(story => plain(story.querySelector('.rc-story-status'))).slice(1, 4)).toEqual(['Entered by hand', 'Waiting for approval, not counted yet', 'Not approved, not counted']);
  expect(stories()[0].querySelector('time').dateTime).toBe(items[0].date);
  expect(screen.text()).not.toMatch(/NaN|Invalid Date/);
  screen.click(stories()[0].querySelector('.rc-story-name'));
  expect(context.setShowUserProfileModal).toHaveBeenCalledWith(alex);
});

test('stories are grouped by week, and a week’s total counts only rows that count', () => {
  items = [row('verified', { meters: '2000' }), row('manual', { meters: 1000, verificationStatus: 'unverified', date: at(12) }), row('pending', { meters: 50000, verificationStatus: 'pending_review' }),
    row('test', { meters: 50000, isTest: true }), { id: 'joined', type: 'join', userId: alex.id, user: alex, date: at(11) }, row('older', { date: at(2) })];
  context.getActivityFeed.mockImplementation(() => ({ items, total: 30, hasMore: true }));
  render();
  expect(screen.texts('.rc-feed-week header')).toEqual(['This week3 km by 1 rower', 'Last week', 'Sep 28 to Oct 42 km by 1 rower']);
  expect(screen.text('[role="status"]')).toBe('Showing 6 of 30 stories');
  screen.click('Show older activity (24 more)');
  expect(context.feedPage).toBe(2);
  // While a search or a filter leaves rows out, a total for the week would be misleading.
  context.feedSearchQuery = 'Alex';
  render();
  expect(screen.texts('.rc-feed-week header')).toEqual(['This week', 'Last week', 'Sep 28 to Oct 4']);
});

test('badges sit under the row that earned them; on another day they are a story of their own', () => {
  const four = ACHIEVEMENTS.slice(0, 4).map(({ id, name }) => ({ id, name }));
  items = [badge('with-row', [four[0]]), row('the-row'), badge('alone', four, { date: at(14) })];
  render();
  expect(stories()).toHaveLength(2);
  expect(plain(stories()[0].querySelector('.rc-wins'))).toBe(`Earned ${four[0].name}`);
  expect(stories()[1].getAttribute('aria-label')).toBe(`Alex Rivera earned ${four[0].name}, ${four[1].name}, ${four[2].name} and ${four[3].name}`);
  expect(stories()[1].querySelectorAll('.badge-artwork')).toHaveLength(4);
  expect(screen.all('.badge-artwork').every(art => art.closest('[aria-hidden="true"]'))).toBe(true);
});

test('a new port is everyone’s news and says whose row took the boat there', async () => {
  items = [{ id: 'port-portland', type: 'port', userId: alex.id, user: alex, stop: CREW_STOPS[1], next: CREW_STOPS[2], date: at(15) }];
  render();
  expect(plain(stories()[0].querySelector('.rc-story-line'))).toBe('The boat reached Portland');
  expect(plain(stories()[0].querySelector('.rc-story-pace'))).toBe('Alex Rivera’s row took it there. San Francisco is 650 km further.');
  await screen.clickAndWait('👏 Kudos for this news, 0 so far');
  expect(context.toggleReaction).toHaveBeenCalledWith('port-portland', '👏');
});

test('search is trimmed and starts at the first page, and closing it brings everything back', () => {
  context.feedPage = 3;
  render();
  screen.click('Search activity');
  const input = screen.find('#activity-search input');
  expect(plain(input.labels[0])).toContain('Find a rower, group, or challenge');
  screen.type(input, '  Alex  ');
  expect(context.getActivityFeed).toHaveBeenLastCalledWith('Alex', 1, 'all');
  screen.click('Milestones');
  expect(context.setFeedTypeFilter).toHaveBeenCalledWith('milestone');
  expect(screen.button('Milestones').getAttribute('aria-pressed')).toBe('true');
  screen.click('Close search');
  expect(context.feedSearchQuery).toBe('');
  expect(screen.find('#activity-search')).toBeNull();
  expect(document.activeElement).toBe(screen.button('Search activity'));
});

test('no results offers the way back, and loading is never mistaken for empty', () => {
  items = [];
  Object.assign(context, { feedSearchQuery: 'No such rower', feedTypeFilter: 'milestone', feedPage: 4 });
  render();
  expect(screen.text('.rc-empty')).toContain('Nothing found for “No such rower”');
  screen.click('Show everything');
  expect([context.feedSearchQuery, context.feedTypeFilter, context.feedPage]).toEqual(['', 'all', 1]);
  context.isLoading = true;
  render();
  expect(screen.text('.rc-empty')).toBe('Fetching the latest from the crew…');
  context.isLoading = false;
  render();
  expect(screen.text('.rc-empty')).toContain('Nothing has happened yet');
  screen.click('Log a row');
  expect(context.setShowLogModal).toHaveBeenCalledWith(true);
});

test('visitors can read stories and open profiles, but not react or comment', () => {
  context.currentUser = null;
  render();
  expect(stories()).toHaveLength(1);
  expect(screen.find('.rc-responses')).toBeNull();
  expect(screen.buttons('Log a row')).toHaveLength(0);
  screen.click('View Alex Rivera profile');
  expect(context.setShowUserProfileModal).toHaveBeenCalledWith(alex);
  screen.click('Sign in with Google');
  expect(context.handleSignIn).toHaveBeenCalledTimes(1);
  expect(context.toggleReaction).not.toHaveBeenCalled();
});

test('kudos go to exactly this story once, however often it is tapped while saving', async () => {
  let finish;
  context.getReactionCounts.mockReturnValue({ '👏': 2, '🔥': 1 });
  context.toggleReaction.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
  render();
  const kudos = screen.button('👏 Kudos for Alex Rivera’s story, 2 so far');
  act(() => { kudos.click(); kudos.click(); });
  expect(context.toggleReaction.mock.calls).toEqual([['actual-session', '👏']]);
  expect([kudos, screen.button('🔥: 1 reaction'), screen.button('Add a reaction')].every(button => button.disabled)).toBe(true);
  await act(async () => finish());
  expect(kudos.disabled).toBe(false);
});

test('you are not asked to cheer for yourself, but you see the kudos you got', () => {
  items = [row('mine', { userId: 'me', user: { id: 'me', name: 'Me Myself' } })];
  render();
  expect(screen.buttons(/Kudos/)).toHaveLength(0);
  context.getReactionCounts.mockReturnValue({ '👏': 1 });
  render();
  expect(screen.buttons('👏 Kudos for your own story, 1 so far')).toHaveLength(1);
});

test('the reaction picker closes with Escape, or after a choice, and gives the focus back', async () => {
  render();
  const opener = screen.button('Add a reaction');
  screen.click(opener);
  expect(screen.find('[aria-label="Choose a reaction"]')).not.toBeNull();
  screen.key('Escape');
  expect(screen.find('[aria-label="Choose a reaction"]')).toBeNull();
  expect(document.activeElement).toBe(opener);
  screen.click(opener);
  await screen.clickAndWait('React with 🔥');
  expect(context.toggleReaction).toHaveBeenCalledWith('actual-session', '🔥');
  expect(screen.find('[aria-label="Choose a reaction"]')).toBeNull();
});

test('a comment is posted once, keeps who it answers, and your text survives a failure', async () => {
  let fail;
  context.getItemComments.mockReturnValue([{ id: 'comment-a', userId: alex.id, text: 'Great row!' }]);
  context.addComment.mockImplementation(() => new Promise((resolve, reject) => { fail = reject; }));
  render();
  expect(screen.text('.rc-comment-latest')).toBe('Alex Great row!');
  screen.click('Show comments (1)');
  expect(screen.buttons('Delete your comment')).toHaveLength(0);
  screen.click('Reply to Alex Rivera');
  expect(context.replyingTo['actual-session']).toEqual({ commentId: 'comment-a', userId: alex.id, userName: alex.name });
  const input = screen.find('.rc-comment-form input');
  const submit = () => screen.find('.rc-comment-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  screen.type(input, 'Thanks, Alex!');
  act(() => { submit(); submit(); });
  expect(context.addComment.mock.calls).toEqual([['actual-session', alex.id]]);
  expect([input.disabled, screen.button('Posting comment').disabled]).toEqual([true, true]);
  await act(async () => fail(new Error('Synthetic unavailable service')));
  expect(screen.text('[role="alert"]')).toBe('That comment wasn’t posted. Your text is still here.');
  expect([input.disabled, input.value]).toEqual([false, 'Thanks, Alex!']);
  context.addComment.mockResolvedValueOnce(undefined);
  await act(async () => { submit(); });
  expect(context.addComment).toHaveBeenCalledTimes(2);
  expect(screen.find('[role="alert"]')).toBeNull();
});

test('only an admin can delete a story, and only after confirming', () => {
  render();
  expect(screen.buttons(/delete feed item/)).toHaveLength(0);
  context.isAdmin = true;
  const confirm = jest.spyOn(window, 'confirm').mockReturnValue(false);
  render();
  screen.click('Admin: delete feed item');
  expect(context.deleteActivity).not.toHaveBeenCalled();
  confirm.mockReturnValue(true);
  screen.click('Admin: delete feed item');
  expect(context.deleteActivity).toHaveBeenCalledWith('actual-session', 'row');
});
