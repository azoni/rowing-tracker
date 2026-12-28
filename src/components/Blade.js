import React from 'react';
import AvatarOrPhoto from './Avatar';
import { getCrewBlade } from '../utils/crewColor';
import './Blade.css';

// A hatchet blade in a 40 x 20 view, with its shaft joining on the left at a height of 7.8.
const OUTLINE = 'M1 6.6C6 6.3 9.5 3.4 14 2.9L34.6 1.3C37.1 1.1 38.7 2.6 38.8 5L39 14.6C39 17.2 37.5 18.7 35 18.6L17.4 17.4C11.6 17 9 9.6 1 9Z';
const MARKS = {
  tip: 'M27.5 1.9L34.6 1.3C37.1 1.1 38.7 2.6 38.8 5L39 14.6C39 17.2 37.5 18.7 35 18.6L27.5 18.1Z',
  halves: 'M11 10L38.9 10L39 14.6C39 17.2 37.5 18.7 35 18.6L17.4 17.4C14.4 17.2 12.6 13.4 11 10Z',
  chevron: 'M18.4 2.6L24.6 2.1L30.4 10L25.2 17.9L19 17.5L24.4 10Z',
};

export function BladeShape({ blade }) {
  return <g className="rc-blade-shape" style={{ '--paint': blade.color }}>
    <path className="rc-blade-under" d={OUTLINE} />
    <path className="rc-blade-paint" d={OUTLINE} />
    {MARKS[blade.pattern] && <path className="rc-blade-mark" d={MARKS[blade.pattern]} />}
    <path className="rc-blade-edge" d={OUTLINE} />
  </g>;
}

export default function Blade({ user, className = '' }) {
  return <svg className={`rc-blade ${className}`} viewBox="0 0 40 20" aria-hidden="true" focusable="false">
    <BladeShape blade={getCrewBlade(user)} />
  </svg>;
}

// A member's picture with their own blade beside it: the same pair on every screen.
export function CrewAvatar({ user, size = 44, showBody = false }) {
  return <span className={`rc-avatar${user?.avatar?.head && !showBody ? ' is-drawn' : ''}`} style={{ '--avatar': `${size}px` }}>
    <AvatarOrPhoto user={user} size={size} showBody={showBody} />
    <Blade user={user} className="rc-avatar-blade" />
  </span>;
}
