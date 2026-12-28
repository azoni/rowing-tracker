import React from 'react';
import AvatarOrPhoto from './Avatar';
import { BladeShape } from './Blade';
import { getCrewBlade } from '../utils/crewColor';
import { BOAT_VIEW, getCrewBoat } from '../utils/crewBoat';
import './CrewBoat.css';

const { width, height, middle } = BOAT_VIEW;
const percent = value => `${value / width * 100}%`;

function Hull({ length }) {
  const stern = (width - length) / 2;
  const bow = stern + length;
  const [aft, fore] = [stern + length * .16, stern + length * .7];
  return <>
    <path className="rc-hull" d={`M${stern} ${middle}C${aft} ${middle - 16} ${fore} ${middle - 17} ${bow} ${middle}C${fore} ${middle + 17} ${aft} ${middle + 16} ${stern} ${middle}Z`} />
    <path className="rc-hull-line" d={`M${stern + 10} ${middle}H${stern + length * .13}M${bow - length * .15} ${middle}H${bow - 8}`} />
    <circle className="rc-hull-ball" cx={bow} cy={middle} r="2.6" />
  </>;
}

// This week's boat from above. rowers: [{ id, user }], the week's furthest first, in the stroke seat.
export default function CrewBoat({ rowers = [], faces = true, label }) {
  const boat = getCrewBoat(rowers.length);
  return <div className="rc-boat" role="img" aria-label={label}>
    <div className="rc-boat-moving" data-boat={boat.name}>
      <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true" focusable="false">
        {boat.seatList.filter(seat => seat.taken).flatMap(seat => seat.sides.map(side => (
          <g key={`${seat.index}-${side}`} transform={`translate(${seat.x} ${middle})`}>
            <g className={`rc-oar is-${side}`}>
              <path className="rc-oar-shaft" d="M6 0H42" />
              <g transform="translate(40 -4.3) scale(.55)"><BladeShape blade={getCrewBlade(rowers[seat.index].user)} /></g>
            </g>
          </g>
        )))}
        <Hull length={boat.length} />
        {boat.seatList.map(seat => <circle key={seat.index} className={`rc-seat${seat.taken ? ' is-taken' : ''}`} cx={seat.x} cy={middle} r={seat.taken ? 9.5 : 3.6} />)}
      </svg>
      {faces && rowers.length > 0 && <span className="rc-boat-faces" aria-hidden="true">
        {boat.seatList.filter(seat => seat.taken).map(seat => <span key={seat.index} style={{ left: percent(seat.x) }}>
          <AvatarOrPhoto user={rowers[seat.index].user} size={26} />
        </span>)}
      </span>}
    </div>
  </div>;
}
