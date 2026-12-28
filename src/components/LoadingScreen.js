import React from 'react';
import { CrewMark } from './CrewIdentity';

// The first thing anyone sees. public/index.html draws the same picture and holds the styles, so nothing jumps when the app takes over.
export default function LoadingScreen({ isUnreachable }) {
  return <div className="app"><div className="initial-loader" role="status" aria-label={isUnreachable ? undefined : 'Loading Row Crew'}>
    <CrewMark />
    {isUnreachable ? <>
      <p>The crew’s rows couldn’t be loaded. Check your connection and try again.</p>
      <button type="button" className="rc-btn" onClick={() => window.location.reload()}>Try again</button>
    </> : <i className="initial-loader-lane" />}
  </div></div>;
}
