import React from 'react';
import { BladeShape } from './Blade';
import { CrewMark } from './CrewIdentity';
import { getCrewBlade } from '../utils/crewColor';
import './CrewCard.css';

// The picture people send to a friend: night water, their own oar and plain numbers. html2canvas redraws it, and that
// can't read color-mix() or condensed type. So this card keeps to plain hex colours, whatever theme is on.
const CrewCard = React.forwardRef(function CrewCard({ user, when, children }, ref) {
  return <div className="rc-card" ref={ref}>
    <div className="rc-card-top"><span className="rc-card-mark"><CrewMark /></span><strong>Row Crew</strong><span>{when}</span></div>
    {children}
    <svg className="rc-card-oar" viewBox="0 0 300 24" width="300" height="24" aria-hidden="true" focusable="false">
      <path d="M2 10H262" stroke="#C6D3D3" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      <g transform="translate(258 2.2)"><BladeShape blade={getCrewBlade(user)} /></g>
    </svg>
    <div className="rc-card-end">Row around the world with us: <b>rowcrew.netlify.app</b></div>
  </div>;
});

export default CrewCard;

// Two or three numbers in a row, each with its own words under it.
export const CardFacts = ({ facts }) => <div className="rc-card-facts">{facts.map(([value, label]) => (
  <div key={label}><b>{value}</b><span>{label}</span></div>
))}</div>;
