import React, { useEffect, useRef } from 'react';
import { BladeShape } from './Blade';
import CrewIcon from './CrewIcons';
import { getCrewBlade } from '../utils/crewColor';
import './StorySlides.css';

// Full-screen pages with one thing on each: the month recap and the year summary. Night water and the member's own
// paint take turns, and their oar takes a stroke with every page.
// slides: [{ key, title, text, body, wide }], where wide pages (lists, the card to share) have no room for the oar.
export default function StorySlides({ label, slides, index, setIndex, user, onClose, onShare, shareLabel }) {
  const frame = useRef(null);
  const last = slides.length - 1;
  const at = Math.min(Math.max(index, 0), last);
  const slide = slides[at];
  const blade = getCrewBlade(user);
  const painted = at % 2 === 1 && at !== last;
  const go = step => setIndex(Math.min(Math.max(at + step, 0), last));

  // Refs, so the listeners are set up once and still see the current page.
  const keys = useRef(null);
  keys.current = event => {
    if (event.key === 'Escape') onClose();
    else if (event.key === 'ArrowRight') go(1);
    else if (event.key === 'ArrowLeft') go(-1);
    else if (event.key === 'Tab') {
      const buttons = [...frame.current.querySelectorAll('button')];
      const [first, end] = [buttons[0], buttons[buttons.length - 1]];
      const { activeElement } = document;
      const outside = activeElement === frame.current || !frame.current.contains(activeElement);
      if (outside || activeElement === (event.shiftKey ? first : end)) { event.preventDefault(); (event.shiftKey ? end : first).focus(); }
    }
  };
  useEffect(() => {
    const before = document.activeElement;
    const listen = event => keys.current(event);
    document.addEventListener('keydown', listen);
    frame.current.focus({ preventScroll: true });
    return () => { document.removeEventListener('keydown', listen); before?.focus?.({ preventScroll: true }); };
  }, []);

  // As in any story: the left third goes back, the rest goes on.
  const tap = event => {
    if (event.target.closest('button, a, .rc-card')) return;
    const box = event.currentTarget.getBoundingClientRect();
    go(event.clientX - box.left < box.width / 3 ? -1 : 1);
  };

  return <div ref={frame} className={`rc-slide${painted ? ' is-painted' : ''}${slide.wide ? ' is-wide' : ''}`} style={{ '--paint': blade.color }}
    role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} onClick={tap}>
    <div className="rc-slide-top">
      <span className="rc-slide-bars" aria-hidden="true">{slides.map((item, i) => <i key={item.key} className={i <= at ? 'is-done' : ''} />)}</span>
      <button type="button" className="rc-slide-close" aria-label="Close" onClick={onClose}><CrewIcon name="close" size={20} /></button>
    </div>
    <svg className="rc-slide-oar" data-stroke={at % 2 ? 'finish' : 'catch'} viewBox="0 0 300 24" aria-hidden="true" focusable="false">
      <path d="M0 9.4H222" /><g transform="translate(218 -4) scale(1.74)"><BladeShape blade={blade} /></g>
    </svg>
    <div className="rc-slide-page" aria-live="polite">
      <span className="rc-sr">{`${at + 1} of ${slides.length}`}</span>
      {slide.title && <h2>{slide.title}</h2>}
      {slide.text && <p>{slide.text}</p>}
      {slide.body}
    </div>
    <div className="rc-slide-foot">
      {at === last && onShare ? <>
        <button type="button" onClick={onClose}>Done</button>
        <button type="button" className="rc-slide-go" onClick={onShare}>{shareLabel}</button>
      </> : <>
        {at > 0 && <button type="button" onClick={() => go(-1)}>Back</button>}
        <button type="button" className="rc-slide-go" onClick={at < last ? () => go(1) : onClose}>{at < last ? 'Next' : 'Done'}</button>
      </>}
    </div>
  </div>;
}
