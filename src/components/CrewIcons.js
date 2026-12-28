import React from 'react';

// One quiet line set for the interface. Badges and ranks keep their own coloured art.
const PATHS = {
  home: <path d="M4 11.1 12 4.4l8 6.7V19a1 1 0 0 1-1 1h-4.6v-5.6H9.6V20H5a1 1 0 0 1-1-1Z" />,
  activity: <><path d="M10.4 6.4H20M10.4 12H17M10.4 17.6H20" /><path d="M5.3 6.4h.01M5.3 12h.01M5.3 17.6h.01" strokeWidth="3.4" /></>,
  crew: <><circle cx="9.2" cy="8.6" r="3.3" /><path d="M3.4 19.2c.5-3.3 2.8-5.1 5.8-5.1s5.3 1.8 5.8 5.1" /><path d="M15.7 5.5a3.2 3.2 0 0 1 0 6.1M17.8 14.6c1.6.7 2.6 2.3 2.9 4.6" /></>,
  medal: <><circle cx="12" cy="9.2" r="5.2" /><path d="m8.8 13.6-1.4 6.2 4.6-2.3 4.6 2.3-1.4-6.2" /></>,
  person: <><circle cx="12" cy="8.4" r="3.7" /><path d="M5 19.6c.7-3.8 3.4-5.8 7-5.8s6.3 2 7 5.8" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  search: <><circle cx="10.6" cy="10.6" r="5.9" /><path d="m15.1 15.1 4.9 4.9" /></>,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  map: <path d="m3.5 5.6 5.4-1.8 6.2 2.4 5.4-1.8v14l-5.4 1.8-6.2-2.4-5.4 1.8Zm5.4-1.8v14m6.2-11.6v14" />,
  check: <path d="m5 12.6 4.3 4.3L19 7.2" />,
  clock: <><circle cx="12" cy="12" r="8" /><path d="M12 7.6V12l3 2" /></>,
  comment: <path d="M20 11.4c0 4-3.6 7-8 7-1 0-2-.2-2.9-.5L4.6 19.6l1.3-3.5A6.6 6.6 0 0 1 4 11.4c0-4 3.6-7 8-7s8 3 8 7Z" />,
  react: <><path d="M19.3 10.6A7.6 7.6 0 1 1 13.4 4.7" /><path d="M8.8 13.9c.7 1 1.8 1.6 3.2 1.6s2.5-.6 3.2-1.6" /><path d="M9.2 9.9h.01M14.8 9.9h.01" strokeWidth="2.4" /><path d="M18.4 3v5M15.9 5.5h5" /></>,
  bell: <><path d="M6.4 16.4V11a5.6 5.6 0 0 1 11.2 0v5.4l1.4 1.8H5Z" /><path d="M10.2 20.4h3.6" /></>,
  shield: <path d="M12 3.8 5.4 6.2v5.2c0 4.2 2.7 7.3 6.6 8.8 3.9-1.5 6.6-4.6 6.6-8.8V6.2Z" />,
  bin: <><path d="M5 7h14M10 7V4.8h4V7M7 7l.8 12.2h8.4L17 7" /><path d="M10.4 10.6v5M13.6 10.6v5" /></>,
  book: <path d="M12 6.6C10.3 5.3 7.8 4.8 4.5 5v12.6c3.3-.2 5.8.3 7.5 1.6 1.7-1.3 4.2-1.8 7.5-1.6V5c-3.3-.2-5.8.3-7.5 1.6Zm0 0v12.6" />,
};

export default function CrewIcon({ name, size = 22 }) {
  return <svg className="rc-icon" viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{PATHS[name]}</svg>;
}
