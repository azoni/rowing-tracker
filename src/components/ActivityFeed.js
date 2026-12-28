import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { getWeekLabel, getWeekTotals, groupFeedByWeek } from '../utils/crewFeed';
import { firstName, formatDistance, plural } from '../utils/distance';
import FeedStory, { storySentence } from './FeedStory';
import CrewIcon from './CrewIcons';
import './ActivityFeed.css';

const FILTERS = [['all', 'Everything'], ['row', 'Rows'], ['milestone', 'Milestones']];
const KUDOS = '👏';

function Comments({ item, busy, onPost }) {
  const { currentUser, users, getItemComments, newComment, setNewComment, replyingTo, setReplyingTo, deleteComment } = useApp();
  const replyTo = replyingTo[item.id];
  return <div className="rc-comments" id={`comments-${item.id}`}>
    {getItemComments(item.id).map(comment => {
      const author = users[comment.userId];
      return <div className="rc-comment" key={comment.id}>
        <p><strong>{firstName(author)}</strong> {comment.replyToName && <span className="rc-comment-to">to {comment.replyToName.split(' ')[0]}: </span>}{comment.text}</p>
        <button type="button" className="rc-link" aria-label={`Reply to ${author?.name || 'crew member'}`} disabled={busy}
          onClick={() => setReplyingTo(previous => ({ ...previous, [item.id]: { commentId: comment.id, userId: comment.userId, userName: author?.name || 'User' } }))}>Reply</button>
        {comment.userId === currentUser?.uid && <button type="button" className="rc-link" aria-label="Delete your comment"
          onClick={() => deleteComment(comment.id, comment.userId)}>Delete</button>}
      </div>;
    })}
    {replyTo && <p className="rc-comment-replying">Replying to {replyTo.userName?.split(' ')[0]}
      <button type="button" className="rc-link" aria-label="Cancel reply" onClick={() => setReplyingTo(previous => ({ ...previous, [item.id]: null }))}>Cancel</button></p>}
    <form className="rc-comment-form" aria-label={`Comment on: ${storySentence(item)}`} onSubmit={event => { event.preventDefault(); onPost(item); }}>
      <input type="text" maxLength={200} disabled={busy} value={newComment[item.id] || ''}
        aria-label={replyTo ? `Reply to ${replyTo.userName}` : 'Add a comment'}
        placeholder={replyTo ? `Reply to ${replyTo.userName?.split(' ')[0]}` : 'Add a comment'}
        onChange={event => setNewComment(previous => ({ ...previous, [item.id]: event.target.value }))} />
      <button type="submit" className="rc-btn is-small" aria-label={busy ? 'Posting comment' : 'Post comment'} disabled={busy || !newComment[item.id]?.trim()}>{busy ? 'Posting…' : 'Post'}</button>
    </form>
  </div>;
}

export default function ActivityFeed() {
  const {
    currentUser, users, entries = [], isAdmin, isLoading, deleteActivity, handleSignIn,
    selectedGroupId, getSelectedGroup, setShowLogModal, setShowUserProfileModal,
    feedSearchQuery, setFeedSearchQuery, feedTypeFilter, setFeedTypeFilter, feedPage, setFeedPage, getActivityFeed,
    REACTION_EMOJIS, getReactionCounts, hasUserReacted, toggleReaction, showReactionPicker, setShowReactionPicker,
    getItemComments, expandedComments, setExpandedComments, newComment, addComment,
  } = useApp();
  const [pending, setPending] = useState({});
  const [errors, setErrors] = useState({});
  const [searching, setSearching] = useState(Boolean(feedSearchQuery));
  const pendingRef = useRef(new Set());
  const pickerButtons = useRef(new Map());
  const searchButton = useRef(null);
  const now = new Date();
  const query = feedSearchQuery.trim();
  const feed = getActivityFeed(query, feedPage, feedTypeFilter);
  const hasResponses = id => getItemComments(id).length > 0 || Object.values(getReactionCounts(id)).some(count => count > 0);
  const weeks = groupFeedByWeek(feed.items, hasResponses);
  // A week's total is that whole week, so it is left out while only some of its rows are listed.
  const totals = query || feedTypeFilter === 'milestone' ? new Map()
    : getWeekTotals({ entries, users, memberIds: selectedGroupId ? getSelectedGroup()?.memberIds || [] : null, now });
  const older = feed.total - feed.items.length;
  const narrowed = Boolean(query) || feedTypeFilter !== 'all';

  const run = async (key, itemId, action, message) => {
    if (pendingRef.current.has(key)) return;
    pendingRef.current.add(key);
    setPending(previous => ({ ...previous, [key]: true }));
    setErrors(previous => ({ ...previous, [itemId]: '' }));
    try {
      await action();
    } catch {
      setErrors(previous => ({ ...previous, [itemId]: message }));
    } finally {
      pendingRef.current.delete(key);
      setPending(previous => ({ ...previous, [key]: false }));
    }
  };
  const react = (id, emoji) => run(`reaction:${id}`, id, () => toggleReaction(id, emoji), 'That reaction wasn’t saved. Try again.');
  const post = item => newComment[item.id]?.trim() && run(`comment:${item.id}`, item.id, () => addComment(item.id, item.userId),
    'That comment wasn’t posted. Your text is still here.');
  const search = value => { setFeedSearchQuery(value); setFeedPage(1); };
  const closeSearch = () => { search(''); setSearching(false); searchButton.current?.focus(); };
  const showEverything = () => { search(''); setSearching(false); setFeedTypeFilter('all'); };
  const closePicker = id => { setShowReactionPicker(null); pickerButtons.current.get(id)?.focus(); };

  useEffect(() => {
    if (!showReactionPicker) return undefined;
    const onKeyDown = event => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setShowReactionPicker(null);
      pickerButtons.current.get(showReactionPicker)?.focus();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [showReactionPicker, setShowReactionPicker]);

  const responses = (item, own) => {
    const counts = getReactionCounts(item.id);
    const comments = getItemComments(item.id);
    const saving = Boolean(pending[`reaction:${item.id}`]);
    const open = Boolean(expandedComments[item.id]);
    const latest = comments[comments.length - 1];
    const toggleComments = () => setExpandedComments(previous => ({ ...previous, [item.id]: !previous[item.id] }));
    const whose = item.type === 'port' ? 'this news' : own ? 'your own story' : `${item.user?.name || 'this crew member'}’s story`;
    return <>
      <div className="rc-responses">
        {(!own || counts[KUDOS] > 0) && <button type="button" className="rc-kudos" aria-pressed={hasUserReacted(item.id, KUDOS)} disabled={saving}
          aria-label={`${KUDOS} Kudos for ${whose}, ${counts[KUDOS] || 0} so far`} onClick={() => react(item.id, KUDOS)}>
          <span aria-hidden="true">{KUDOS}</span>{counts[KUDOS] > 0 ? counts[KUDOS] : 'Kudos'}</button>}
        {REACTION_EMOJIS.filter(emoji => emoji !== KUDOS && counts[emoji] > 0).map(emoji => <button type="button" key={emoji} className="rc-kudos"
          aria-pressed={hasUserReacted(item.id, emoji)} aria-label={`${emoji}: ${plural(counts[emoji], 'reaction')}`} disabled={saving} onClick={() => react(item.id, emoji)}>
          <span aria-hidden="true">{emoji}</span>{counts[emoji]}</button>)}
        <div className="rc-picker-anchor">
          <button type="button" className="rc-quiet-btn" aria-label="Add a reaction" title="Add a reaction" disabled={saving}
            ref={node => { if (node) pickerButtons.current.set(item.id, node); else pickerButtons.current.delete(item.id); }}
            aria-expanded={showReactionPicker === item.id} aria-controls={showReactionPicker === item.id ? `reactions-${item.id}` : undefined}
            onClick={() => setShowReactionPicker(showReactionPicker === item.id ? null : item.id)}><CrewIcon name="react" size={20} /></button>
          {showReactionPicker === item.id && <>
            <div className="rc-picker-backdrop" aria-hidden="true" onClick={() => closePicker(item.id)} />
            <div className="rc-picker" id={`reactions-${item.id}`} role="group" aria-label="Choose a reaction">
              {REACTION_EMOJIS.map(emoji => <button type="button" key={emoji} aria-label={`React with ${emoji}`} aria-pressed={hasUserReacted(item.id, emoji)}
                disabled={saving} onClick={() => { closePicker(item.id); react(item.id, emoji); }}>{emoji}</button>)}
            </div>
          </>}
        </div>
        <button type="button" className="rc-quiet-btn" aria-label={`${open ? 'Hide' : 'Show'} comments (${comments.length})`} aria-expanded={open}
          aria-controls={open ? `comments-${item.id}` : undefined} onClick={toggleComments}>
          <CrewIcon name="comment" size={19} />{comments.length || <span className="rc-comment-word">Comment</span>}</button>
        {isAdmin && item.type !== 'port' && <button type="button" className="rc-quiet-btn rc-story-delete" aria-label="Admin: delete feed item" title="Admin: delete"
          onClick={() => { if (window.confirm('Delete this feed item?')) deleteActivity(item.id, item.type); }}><CrewIcon name="close" size={17} /></button>}
      </div>
      {!open && latest && <button type="button" className="rc-comment-latest" onClick={toggleComments}><strong>{firstName(users[latest.userId])}</strong> {latest.text}</button>}
      {open && <Comments item={item} busy={Boolean(pending[`comment:${item.id}`])} onPost={post} />}
      {errors[item.id] && <p className="rc-story-error" role="alert">{errors[item.id]}</p>}
    </>;
  };

  return <section className="rc-activity" aria-labelledby="activity-title">
    <header className="rc-head">
      <div><h2 id="activity-title">Activity</h2>{selectedGroupId && <p>{getSelectedGroup()?.name || 'Your group'}</p>}</div>
      <button type="button" className="rc-icon-btn" ref={searchButton} aria-label={searching ? 'Close search' : 'Search activity'} aria-expanded={searching}
        aria-controls="activity-search" onClick={() => searching ? closeSearch() : setSearching(true)}><CrewIcon name={searching ? 'close' : 'search'} /></button>
    </header>
    {searching && <label className="rc-search" id="activity-search"><span className="rc-sr">Find a rower, group, or challenge</span><CrewIcon name="search" size={20} />
      <input type="search" autoFocus value={feedSearchQuery} placeholder="Find a rower" onChange={event => search(event.target.value)}
        onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); closeSearch(); } }} /></label>}
    <div className="rc-tabs" role="group" aria-label="Show">
      {FILTERS.map(([key, label]) => <button type="button" key={key} aria-pressed={feedTypeFilter === key}
        onClick={() => { setFeedTypeFilter(key); setFeedPage(1); }}>{label}</button>)}
    </div>
    <p className={query ? 'rc-activity-count' : 'rc-sr'} role="status">{isLoading ? 'Loading activity…'
      : feed.total > 0 ? `Showing ${feed.items.length} of ${plural(feed.total, 'story', 'stories')}` : narrowed ? 'Nothing found' : 'Nothing has happened yet'}</p>

    {weeks.map(week => {
      const total = totals.get(week.key);
      const label = getWeekLabel(week.date, now);
      return <section className="rc-feed-week" key={week.key} aria-label={label}>
        <header><h3>{label}</h3>
          {total && <p><strong>{formatDistance(total.meters)}</strong> by {plural(total.rowers.size, 'rower')}</p>}</header>
        <ol>{week.items.map(({ item, wins }) => {
          const own = Boolean(currentUser) && item.userId === currentUser.uid;
          return <li key={item.id}><FeedStory item={item} wins={wins} own={own} onProfile={setShowUserProfileModal}>
            {currentUser && responses(item, own)}</FeedStory></li>;
        })}</ol>
      </section>;
    })}

    {feed.items.length === 0 && <div className="rc-empty">
      {isLoading ? <p>Fetching the latest from the crew…</p> : narrowed ? <>
        <h3>{query ? `Nothing found for “${query}”` : feedTypeFilter === 'row' ? 'No rows yet' : 'No milestones yet'}</h3>
        <p>{query ? 'Try another name, or go back to everything the crew has done.' : 'Everything else the crew has done is one tap away.'}</p>
        <button type="button" className="rc-btn is-quiet" onClick={showEverything}>Show everything</button>
      </> : <>
        <h3>Nothing has happened yet</h3>
        <p>Rows, badges and new ports show up here. The first row starts the story.</p>
        <button type="button" className="rc-btn" onClick={currentUser ? () => setShowLogModal(true) : handleSignIn}>{currentUser ? 'Log a row' : 'Sign in to row'}</button>
      </>}
    </div>}
    {feed.hasMore && <button type="button" className="rc-btn is-quiet is-wide" onClick={() => setFeedPage(previous => previous + 1)}>Show older activity ({older.toLocaleString('en-US')} more)</button>}
    {!currentUser && feed.items.length > 0 && <div className="rc-invite">
      <p>Sign in to give kudos, comment, and add your own rows.</p>
      <button type="button" className="rc-btn" onClick={handleSignIn}>Sign in with Google</button>
    </div>}
  </section>;
}
