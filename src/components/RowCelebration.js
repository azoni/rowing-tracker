import React, { useEffect, useRef, useState } from 'react';
import { formatExactMeters } from '../utils/distance';
import CrewBoat from './CrewBoat';
import './RowCelebration.css';

const COUNT_MS = 2000;
const STAY_MS = 1500;

// Right after a row is saved: your own single, your own blades, and the meters you just rowed.
export default function RowCelebration({ meters, user, onComplete }) {
  const [still] = useState(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches));
  const [count, setCount] = useState(still ? meters : 0);
  const [done, setDone] = useState(still);
  // A ref, so a new onComplete from the parent doesn't start the count again.
  const finish = useRef(onComplete);
  finish.current = onComplete;

  useEffect(() => {
    if (!meters) return undefined;
    let frame;
    let timer;
    const end = () => { setDone(true); timer = setTimeout(() => finish.current?.(), STAY_MS); };
    if (still) end();
    else {
      let start;
      const step = now => {
        if (start === undefined) start = now;
        const part = Math.min((now - start) / COUNT_MS, 1);
        setCount(Math.round((1 - (1 - part) ** 3) * meters));
        if (part < 1) frame = requestAnimationFrame(step);
        else end();
      };
      frame = requestAnimationFrame(step);
    }
    return () => { cancelAnimationFrame(frame); clearTimeout(timer); };
  }, [meters, still]);

  return <div className="rc-saved" onClick={() => finish.current?.()}>
    <CrewBoat rowers={user ? [{ id: user.id, user }] : []} label="Your boat" />
    <p className="rc-saved-meters" aria-hidden="true">{formatExactMeters(count)}</p>
    <p className="rc-saved-line" role="status">{done ? `Saved. ${formatExactMeters(meters)} in your logbook.` : ''}</p>
    <button type="button" className="rc-link">Go on</button>
  </div>;
}
